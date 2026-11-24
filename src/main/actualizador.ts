import { app, BrowserWindow, dialog, safeStorage } from 'electron'
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from 'fs'
import { basename, join } from 'path'
import { createHash, createPrivateKey, generateKeyPairSync, type KeyObject } from 'crypto'
import { pool } from './db'
import { manejar } from './ipcSeguro'
import { exigirAdministrador, obtenerSesion } from './sesion'
import { anotar } from './registroErrores'
import { lanzarAparte } from './lanzarAparte'
import {
  abrirClavePrivada,
  claveVigenteDeLaCadena,
  esLaClaveDeTics,
  textoClaveNueva,
  firmaValida,
  firmarCon,
  hayClaveFirma,
  huellaArchivo
} from './firmaActualizacion'
import {
  compararVersiones,
  textoFirmado,
  versionDeInstalador,
  type ActualizacionDisponible,
  type DatosPublicarVersion,
  type EstadoActualizaciones,
  type ProgresoActualizacion,
  type VersionPublicada
} from '../shared/versiones'

// Actualizaciones del programa por la base de datos (migracion
// 047). El administrador publica el instalador nuevo desde la app (Actualizar la base,
// Actualizaciones del programa): se firma con la clave de TICs y se guarda en partes. Cada PC, al
// abrir, ve si hay una version mas nueva, avisa y la persona elige "Actualizar ahora" o "Mas tarde"
// (si es obligatoria, solo "Actualizar ahora"). Antes de instalar se revisa que el archivo llego
// entero (SHA-256) y firmado por TICs (Ed25519). El instalador se corre en silencio y vuelve a
// abrir el HelpDesk solo.
// En desarrollo no se busca ni se instala nada (el programa no esta instalado).

const PARTE = 1024 * 1024
const carpetaTemporal = (): string => join(app.getPath('temp'), 'helpdesk-actualizacion')
let ocupado = false

function avisarProgreso(p: ProgresoActualizacion): void {
  for (const v of BrowserWindow.getAllWindows()) v.webContents.send('actualizacion:progreso', p)
}

interface FilaVersion {
  id: number
  version: string
  obligatoria: boolean
  notas: string
  sha256: string
  firma: string
  tamano: string
  partes: number
  subida_por: string
  subida_en: Date
}

const aPublicada = (f: FilaVersion): VersionPublicada => ({
  version: f.version,
  obligatoria: f.obligatoria,
  notas: f.notas,
  megas: Math.round(Number(f.tamano) / 104857.6) / 10,
  subidaPor: f.subida_por,
  subidaEn: f.subida_en.toISOString()
})

async function versionesListas(): Promise<FilaVersion[]> {
  const { rows } = await pool.query<FilaVersion>(
    'SELECT * FROM versiones_app WHERE lista ORDER BY subida_en DESC, id DESC'
  )
  return rows
}

// La clave publica vigente: la del programa y, si se cambio desde la app (055), la ultima de la
// cadena que la base guarda firmada por la anterior. Sin la 055, la del programa.
async function claveVigente(): Promise<string> {
  try {
    const { rows } = await pool.query<{ clave_publica: string; firma: string }>(
      'SELECT clave_publica, firma FROM claves_firma ORDER BY id'
    )
    return claveVigenteDeLaCadena(rows)
  } catch {
    return claveVigenteDeLaCadena([])
  }
}
const huellaClave = (clavePublicaPem: string): string =>
  createHash('sha256').update(clavePublicaPem.trim()).digest('hex').slice(0, 16)

// La version mas nueva publicada, si es mas nueva que la de esta PC y viene firmada por TICs
async function pendiente(): Promise<FilaVersion | null> {
  const [ultima] = await versionesListas()
  if (!ultima || compararVersiones(ultima.version, app.getVersion()) <= 0) return null
  if (
    !firmaValida(textoFirmado(ultima.version, ultima.sha256), ultima.firma, await claveVigente())
  ) {
    anotar('AVISO', 'actualización', `La versión ${ultima.version} no tiene la firma de TICs`)
    return null
  }
  return ultima
}

async function buscar(): Promise<ActualizacionDisponible | null> {
  if (!app.isPackaged) return null
  try {
    const v = await pendiente()
    return v ? { ...aPublicada(v), actual: app.getVersion() } : null
  } catch {
    // Sin conexion o sin la migracion 047: se vuelve a mirar mas tarde
    return null
  }
}

// Baja el instalador por partes a la carpeta temporal y revisa huella, tamano y firma
async function bajar(v: FilaVersion): Promise<string> {
  rmSync(carpetaTemporal(), { recursive: true, force: true })
  mkdirSync(carpetaTemporal(), { recursive: true })
  const ruta = join(carpetaTemporal(), `helpdesk-ti-${v.version}-setup.exe`)
  const archivo = createWriteStream(ruta)
  const huella = createHash('sha256')
  let bytes = 0
  try {
    for (let n = 0; n < v.partes; n++) {
      const { rows } = await pool.query<{ datos: Buffer }>(
        'SELECT datos FROM versiones_app_partes WHERE version_id = $1 AND n = $2',
        [v.id, n]
      )
      if (!rows[0]) throw new Error(`Falta la parte ${n + 1} de ${v.partes} de la actualización.`)
      huella.update(rows[0].datos)
      bytes += rows[0].datos.length
      if (!archivo.write(rows[0].datos)) {
        await new Promise<void>((r) => archivo.once('drain', () => r()))
      }
      avisarProgreso({ etapa: 'bajando', porcentaje: Math.round(((n + 1) / v.partes) * 100) })
    }
  } finally {
    await new Promise((r) => archivo.end(r))
  }
  avisarProgreso({ etapa: 'revisando', porcentaje: 100 })
  const sha = huella.digest('hex')
  if (bytes !== Number(v.tamano) || sha !== v.sha256) {
    rmSync(ruta, { force: true })
    throw new Error('La actualización llegó dañada (no coincide su huella). Vuelva a intentar.')
  }
  if (!firmaValida(textoFirmado(v.version, sha), v.firma, await claveVigente())) {
    rmSync(ruta, { force: true })
    throw new Error('La actualización no tiene la firma de TICs. No se instaló.')
  }
  return ruta
}

async function instalar(): Promise<void> {
  if (!app.isPackaged) throw new Error('En desarrollo no se instalan actualizaciones.')
  if (ocupado) throw new Error('Ya se está bajando o subiendo una actualización.')
  ocupado = true
  try {
    const v = await pendiente()
    if (!v) throw new Error('No hay una versión nueva para instalar.')
    const ruta = await bajar(v)
    avisarProgreso({ etapa: 'instalando', porcentaje: 100 })
    anotar(
      'AVISO',
      'actualización',
      `Se instala la versión ${v.version} (había ${app.getVersion()})`
    )
    // /S: sin preguntas. --force-run: vuelve a abrir el HelpDesk al terminar.
    await lanzarAparte(ruta, ['/S', '--force-run'])
    // El instalador cierra lo que quede abierto; se le deja un momento para arrancar
    setTimeout(() => app.quit(), 1500)
  } finally {
    ocupado = false
  }
}

// Clave de firma guardada en la PC del administrador (2026-11-24): se guarda UNA vez con el
// archivo .pem y su frase; despues, para publicar basta la sesion de administrador. Queda cifrada
// con la proteccion de datos de Windows (safeStorage, DPAPI) en la carpeta de datos de ese usuario:
// copiada a otra PC u otro usuario no sirve, y la base nunca la ve. Asi, quien tenga la clave de
// conexion a la base no puede firmar un instalador falso.
const archivoClave = (): string => join(app.getPath('userData'), 'firma-actualizaciones.dat')
const claveGuardada = (): boolean => existsSync(archivoClave())
// La frase del .pem, guardada igual (cifrada para este usuario de Windows) para poder verla si el
// administrador la olvida
const archivoFrase = (): string => join(app.getPath('userData'), 'firma-frase.dat')
async function guardarFrase(frase: string): Promise<void> {
  writeFileSync(archivoFrase(), await safeStorage.encryptStringAsync(frase))
}

async function leerClaveGuardada(): Promise<KeyObject> {
  if (!claveGuardada()) {
    throw new Error('Primero guarde la clave de firma de TICs en esta PC.')
  }
  try {
    const { result } = await safeStorage.decryptStringAsync(readFileSync(archivoClave()))
    return createPrivateKey({ key: result, format: 'pem' })
  } catch {
    throw new Error(
      'La clave de firma guardada no se puede leer con este usuario de Windows. Vuelva a guardarla.'
    )
  }
}

// Lo que se eligio en las ventanas de Windows queda aqui, en el proceso principal: la pantalla no
// puede pedir que se firme o se suba otro archivo
let instaladorElegido: { ruta: string; version: string } | null = null
let pemElegido: string | null = null

async function guardarClave(frase: string): Promise<void> {
  exigirAdministrador()
  if (!hayClaveFirma()) {
    throw new Error('Este programa no trae la clave publica de TICs: no se puede firmar.')
  }
  if (!pemElegido) throw new Error('Elija el archivo de la clave de firma (.pem).')
  const clave = abrirClavePrivada(readFileSync(pemElegido, 'utf8'), frase)
  if (!esLaClaveDeTics(clave, await claveVigente())) {
    throw new Error('Esa clave no es la de TICs con la que se armo el programa.')
  }
  if (!(await safeStorage.isAsyncEncryptionAvailable())) {
    throw new Error('Windows no permite cifrar la clave en esta PC.')
  }
  const pem = clave.export({ type: 'pkcs8', format: 'pem' }).toString()
  mkdirSync(app.getPath('userData'), { recursive: true })
  writeFileSync(archivoClave(), await safeStorage.encryptStringAsync(pem))
  await guardarFrase(frase)
  pemElegido = null
  anotar('AVISO', 'actualización', 'Se guardó la clave de firma de TICs en esta PC')
}

// Cambiar la frase de la clave de firma: se crea un .pem nuevo, cifrado con la frase nueva, a
// partir de la clave guardada en esta PC (la clave es la misma; solo cambia la frase del archivo).
// Sirve tambien si se olvido la frase. Basta la sesion de administrador (decision de entrega); queda
// anotado en el registro.
let destinoPem: string | null = null
const FRASE_MINIMA = 12

async function cambiarFrase(fraseNueva: string): Promise<void> {
  exigirAdministrador()
  if (fraseNueva.length < FRASE_MINIMA) {
    throw new Error(`La frase nueva debe tener ${FRASE_MINIMA} caracteres o más.`)
  }
  if (!destinoPem) throw new Error('Elija dónde guardar el archivo nuevo de la clave.')
  const clave = await leerClaveGuardada()
  const pem = clave.export({
    type: 'pkcs8',
    format: 'pem',
    cipher: 'aes-256-cbc',
    passphrase: fraseNueva
  })
  writeFileSync(destinoPem, pem)
  await guardarFrase(fraseNueva)
  anotar(
    'AVISO',
    'actualización',
    `Se cambió la frase de la clave de firma (archivo ${basename(destinoPem)})`
  )
  destinoPem = null
}

// Cambiar la clave de firma (rotacion, migracion 055): si se perdio el archivo de la clave o alguien
// pudo verla. Se crea una clave nueva y la vigente (guardada en esta PC) firma el traspaso; cada PC
// acepta la nueva por esa firma, sin reinstalar. Despues, la vieja ya no sirve para publicar.
// La nueva queda guardada en esta PC (cifrada) con su frase, y en un .pem nuevo donde se elija.
async function cambiarClaveFirma(fraseNueva: string): Promise<string> {
  exigirAdministrador()
  if (fraseNueva.length < FRASE_MINIMA) {
    throw new Error(`La frase debe tener ${FRASE_MINIMA} caracteres o más.`)
  }
  if (!destinoPem) throw new Error('Elija dónde guardar el archivo de la clave nueva.')
  const actual = await leerClaveGuardada()
  if (!esLaClaveDeTics(actual, await claveVigente())) {
    throw new Error(
      'La clave guardada en esta PC no es la vigente: no puede firmar el cambio. Guarde la clave vigente primero.'
    )
  }
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const publicaNueva = publicKey.export({ type: 'spki', format: 'pem' }).toString().trim()
  const firma = firmarCon(actual, textoClaveNueva(publicaNueva))
  // Primero el respaldo .pem y la clave cifrada; recien despues se registra en la base: si algo
  // falla antes, la clave vigente sigue siendo la de antes
  writeFileSync(
    destinoPem,
    privateKey.export({
      type: 'pkcs8',
      format: 'pem',
      cipher: 'aes-256-cbc',
      passphrase: fraseNueva
    })
  )
  const cifrada = await safeStorage.encryptStringAsync(
    privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
  )
  const usuario = obtenerSesion()?.usuario ?? obtenerSesion()?.nombre ?? ''
  await pool.query('SELECT registrar_clave_firma($1, $2, $3)', [publicaNueva, firma, usuario])
  writeFileSync(archivoClave(), cifrada)
  await guardarFrase(fraseNueva)
  anotar(
    'AVISO',
    'actualización',
    `Se cambió la clave de firma (nueva ${huellaClave(publicaNueva)}, archivo ${basename(destinoPem)})`
  )
  destinoPem = null
  return huellaClave(publicaNueva)
}

// Ver la frase guardada, por si el administrador la olvido. Cada vez queda anotado.
async function verFrase(): Promise<string> {
  exigirAdministrador()
  if (!existsSync(archivoFrase())) {
    throw new Error('La frase no está guardada en esta PC. Cámbiela para guardar una nueva.')
  }
  try {
    const { result } = await safeStorage.decryptStringAsync(readFileSync(archivoFrase()))
    anotar('AVISO', 'actualización', 'Se mostró la frase de la clave de firma')
    return result
  } catch {
    throw new Error('La frase guardada no se puede leer con este usuario de Windows.')
  }
}

// Sube las partes de a varias a la vez (mas rapido que de una en una), en orden de lectura
const A_LA_VEZ = 4
async function subirPartes(id: number, ruta: string, partes: number): Promise<void> {
  let n = 0
  let listas = 0
  const enCurso = new Set<Promise<void>>()
  for await (const trozo of createReadStream(ruta, { highWaterMark: PARTE })) {
    const numero = n++
    const tarea: Promise<void> = pool
      .query('SELECT guardar_parte_version($1, $2, $3)', [id, numero, trozo])
      .then(() => {
        listas++
        avisarProgreso({ etapa: 'subiendo', porcentaje: Math.round((listas / partes) * 100) })
      })
      .finally(() => enCurso.delete(tarea))
    enCurso.add(tarea)
    if (enCurso.size >= A_LA_VEZ) await Promise.race(enCurso)
  }
  await Promise.all(enCurso)
}

// Publicar una version (solo administrador, con la clave guardada en esta PC)
async function publicar(d: DatosPublicarVersion): Promise<void> {
  exigirAdministrador()
  if (ocupado) throw new Error('Ya se está bajando o subiendo una actualización.')
  if (!instaladorElegido || !existsSync(instaladorElegido.ruta)) {
    throw new Error('Elija el instalador nuevo (helpdesk-ti-X.Y.Z-setup.exe).')
  }
  const { ruta, version } = instaladorElegido
  const [ultima] = await versionesListas()
  if (ultima && compararVersiones(version, ultima.version) <= 0) {
    throw new Error(
      `La versión ${version} no es más nueva que la publicada (${ultima.version}). Suba el número en package.json y vuelva a armar el instalador.`
    )
  }
  const clave = await leerClaveGuardada()

  ocupado = true
  try {
    avisarProgreso({ etapa: 'revisando', porcentaje: 0 })
    const sha = await huellaArchivo(ruta)
    const firma = firmarCon(clave, textoFirmado(version, sha))
    if (!firmaValida(textoFirmado(version, sha), firma, await claveVigente())) {
      throw new Error('La clave guardada no es la de TICs. Vuelva a guardarla.')
    }
    const tamano = statSync(ruta).size
    const partes = Math.ceil(tamano / PARTE)
    const usuario = obtenerSesion()?.usuario ?? obtenerSesion()?.nombre ?? ''
    const { rows } = await pool.query<{ id: number }>(
      'SELECT iniciar_version($1, $2, $3, $4, $5, $6, $7, $8) AS id',
      [version, d.obligatoria, d.notas, sha, firma, tamano, partes, usuario]
    )
    await subirPartes(rows[0].id, ruta, partes)
    await pool.query('SELECT terminar_version($1)', [rows[0].id])
    instaladorElegido = null
    anotar('AVISO', 'actualización', `Se publicó la versión ${version} (${partes} partes)`)
  } finally {
    ocupado = false
  }
}

async function elegir(
  e: Electron.IpcMainInvokeEvent,
  opciones: Electron.OpenDialogOptions
): Promise<string | null> {
  const ventana = BrowserWindow.fromWebContents(e.sender)
  const r = ventana
    ? await dialog.showOpenDialog(ventana, opciones)
    : await dialog.showOpenDialog(opciones)
  return r.canceled || !r.filePaths[0] ? null : r.filePaths[0]
}

export function registrarIpcActualizador(): void {
  // Todas las PCs, aunque no hayan entrado: asi se actualiza tambien desde la pantalla de entrada
  manejar('actualizacion:buscar', (): Promise<ActualizacionDisponible | null> => buscar())
  manejar('actualizacion:instalar', (): Promise<void> => instalar())

  manejar('actualizacion:estado', async (): Promise<EstadoActualizaciones> => {
    exigirAdministrador()
    return {
      actual: app.getVersion(),
      instalado: app.isPackaged,
      claveFirma: hayClaveFirma(),
      claveGuardada: claveGuardada(),
      fraseGuardada: existsSync(archivoFrase()),
      huellaClave: huellaClave(await claveVigente()),
      publicadas: (await versionesListas()).map(aPublicada)
    }
  })

  manejar(
    'actualizacion:elegirInstalador',
    async (e): Promise<{ ruta: string; version: string; megas: number } | null> => {
      exigirAdministrador()
      const ruta = await elegir(e, {
        title: 'Elegir el instalador nuevo (helpdesk-ti-X.Y.Z-setup.exe)',
        filters: [{ name: 'Instalador del HelpDesk', extensions: ['exe'] }],
        properties: ['openFile']
      })
      if (!ruta) return null
      const version = versionDeInstalador(basename(ruta))
      if (!version) {
        throw new Error(
          'Ese archivo no es un instalador del HelpDesk (helpdesk-ti-X.Y.Z-setup.exe).'
        )
      }
      instaladorElegido = { ruta, version }
      return { ruta, version, megas: Math.round(statSync(ruta).size / 104857.6) / 10 }
    }
  )

  // Guardar la clave de firma en esta PC: elegir el .pem (queda en el proceso principal) y escribir
  // su frase una sola vez
  manejar('actualizacion:elegirClave', async (e): Promise<string | null> => {
    exigirAdministrador()
    pemElegido = await elegir(e, {
      title: 'Elegir la clave de firma de TICs (.pem)',
      filters: [{ name: 'Clave de firma', extensions: ['pem'] }],
      properties: ['openFile']
    })
    return pemElegido ? basename(pemElegido) : null
  })
  manejar('actualizacion:guardarClave', (_e, frase: unknown): Promise<void> => {
    if (typeof frase !== 'string' || !frase) throw new Error('Escriba la frase de la clave.')
    return guardarClave(frase)
  })
  // Cambiar la frase: elegir donde guardar el .pem nuevo (queda en el proceso principal) y cambiarla
  manejar('actualizacion:elegirDestinoClave', async (e): Promise<string | null> => {
    exigirAdministrador()
    const ventana = BrowserWindow.fromWebContents(e.sender)
    const opciones: Electron.SaveDialogOptions = {
      title: 'Guardar la clave de firma con la frase nueva',
      defaultPath: 'clave_privada_firma.pem',
      filters: [{ name: 'Clave de firma', extensions: ['pem'] }]
    }
    const r = ventana
      ? await dialog.showSaveDialog(ventana, opciones)
      : await dialog.showSaveDialog(opciones)
    destinoPem = r.canceled || !r.filePath ? null : r.filePath
    return destinoPem ? basename(destinoPem) : null
  })
  manejar('actualizacion:cambiarFrase', (_e, fraseNueva: unknown): Promise<void> => {
    if (typeof fraseNueva !== 'string') throw new Error('Escriba la frase nueva.')
    return cambiarFrase(fraseNueva)
  })
  manejar('actualizacion:verFrase', (): Promise<string> => verFrase())
  manejar('actualizacion:cambiarClave', (_e, fraseNueva: unknown): Promise<string> => {
    if (typeof fraseNueva !== 'string') throw new Error('Escriba la frase de la clave nueva.')
    return cambiarClaveFirma(fraseNueva)
  })

  manejar('actualizacion:olvidarClave', (): void => {
    exigirAdministrador()
    rmSync(archivoClave(), { force: true })
    rmSync(archivoFrase(), { force: true })
    anotar('AVISO', 'actualización', 'Se quitó la clave de firma de esta PC')
  })

  manejar('actualizacion:publicar', (_e, datos: DatosPublicarVersion): Promise<void> =>
    publicar({
      obligatoria: datos?.obligatoria === true,
      notas: String(datos?.notas ?? '').slice(0, 2000)
    })
  )
}
