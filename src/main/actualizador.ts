import { app, BrowserWindow, dialog } from 'electron'
import { createHash } from 'crypto'
import { createReadStream, createWriteStream, mkdirSync, readFileSync, rmSync, statSync } from 'fs'
import { basename, extname, join } from 'path'
import { pool } from './db'
import { manejar } from './ipcSeguro'
import { exigirAdministrador, obtenerSesion } from './sesion'
import { anotar } from './registroErrores'
import { lanzarAparte } from './lanzarAparte'
import { firmaValida, firmar, hayClaveFirma, huellaArchivo } from './firmaActualizacion'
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

// Actualizaciones del programa por la base de datos (decision de Christopher, 2026-11-19; migracion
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

// La version mas nueva publicada, si es mas nueva que la de esta PC y viene firmada por TICs
async function pendiente(): Promise<FilaVersion | null> {
  const [ultima] = await versionesListas()
  if (!ultima || compararVersiones(ultima.version, app.getVersion()) <= 0) return null
  if (!firmaValida(textoFirmado(ultima.version, ultima.sha256), ultima.firma)) {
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
  if (!firmaValida(textoFirmado(v.version, sha), v.firma)) {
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

// Publicar una version (solo administrador)
async function publicar(d: DatosPublicarVersion): Promise<void> {
  exigirAdministrador()
  if (!hayClaveFirma()) {
    throw new Error('Todavía no se creó la clave de firma de TICs ("npm run clave-firma").')
  }
  if (ocupado) throw new Error('Ya se está bajando o subiendo una actualización.')
  const version = versionDeInstalador(basename(d.instalador))
  if (!version) {
    throw new Error('Elija el instalador que arma el HelpDesk: helpdesk-ti-X.Y.Z-setup.exe.')
  }
  const [ultima] = await versionesListas()
  if (ultima && compararVersiones(version, ultima.version) <= 0) {
    throw new Error(
      `La versión ${version} no es más nueva que la publicada (${ultima.version}). Suba el número en package.json y vuelva a armar el instalador.`
    )
  }
  if (extname(d.clave).toLowerCase() !== '.pem')
    throw new Error('La clave de firma es un archivo .pem.')

  ocupado = true
  try {
    avisarProgreso({ etapa: 'revisando', porcentaje: 0 })
    const sha = await huellaArchivo(d.instalador)
    const firma = firmar(readFileSync(d.clave, 'utf8'), d.frase, textoFirmado(version, sha))
    if (!firmaValida(textoFirmado(version, sha), firma)) {
      throw new Error(
        'Esa clave de firma no es la que lleva el programa. Use la clave de TICs con la que se armó.'
      )
    }
    const tamano = statSync(d.instalador).size
    const partes = Math.ceil(tamano / PARTE)
    const usuario = obtenerSesion()?.usuario ?? obtenerSesion()?.nombre ?? ''
    const { rows } = await pool.query<{ id: number }>(
      'SELECT iniciar_version($1, $2, $3, $4, $5, $6, $7, $8) AS id',
      [version, d.obligatoria, d.notas, sha, firma, tamano, partes, usuario]
    )
    const id = rows[0].id
    let n = 0
    for await (const trozo of createReadStream(d.instalador, { highWaterMark: PARTE })) {
      await pool.query('SELECT guardar_parte_version($1, $2, $3)', [id, n, trozo])
      n++
      avisarProgreso({ etapa: 'subiendo', porcentaje: Math.round((n / partes) * 100) })
    }
    await pool.query('SELECT terminar_version($1)', [id])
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
      return { ruta, version, megas: Math.round(statSync(ruta).size / 104857.6) / 10 }
    }
  )

  manejar('actualizacion:elegirClave', async (e): Promise<string | null> => {
    exigirAdministrador()
    return elegir(e, {
      title: 'Elegir la clave de firma de TICs (.pem)',
      filters: [{ name: 'Clave de firma', extensions: ['pem'] }],
      properties: ['openFile']
    })
  })

  manejar('actualizacion:publicar', (_e, datos: DatosPublicarVersion): Promise<void> => {
    if (
      typeof datos?.instalador !== 'string' ||
      typeof datos?.clave !== 'string' ||
      typeof datos?.frase !== 'string'
    ) {
      throw new Error('Faltan datos para publicar.')
    }
    return publicar({
      instalador: datos.instalador,
      clave: datos.clave,
      frase: datos.frase,
      obligatoria: datos.obligatoria === true,
      notas: String(datos.notas ?? '').slice(0, 2000)
    })
  })
}
