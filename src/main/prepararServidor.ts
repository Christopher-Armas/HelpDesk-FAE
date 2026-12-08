import { app, BrowserWindow, dialog, safeStorage } from 'electron'
import { execFile } from 'child_process'
import { randomInt, randomUUID } from 'crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'fs'
import { basename, dirname, join } from 'path'
import { manejar } from './ipcSeguro'
import { anotar } from './registroErrores'
import { powershell } from './lanzarAparte'
import { problemaConfig, rutaConfig } from './configuracion'
import { baseEnEstaPc, guardar } from './configuracionInicial'
import { autoridadInicio, carpetaComun, CONEXION_PARA_CLIENTES } from './inicioComun'
import { exigirAdministrador } from './sesion'
import {
  claveNueva,
  conClavePgpass,
  esInstaladorPostgres,
  explicarFalla,
  leerAvance,
  type AvancePreparacion,
  type ClavesServidor,
  type EstadoPreparacion
} from '../shared/prepararServidor'

// Prepara una PC servidor nueva sin comandos: instala PostgreSQL, crea la base, los certificados y los
// permisos de red. El trabajo con permiso de administrador lo hace db/servidor/preparar_servidor.ps1;
// aqui se crean las claves, se sigue el avance y se guarda la conexion para este usuario de Windows
// (el permiso puede darlo otra cuenta, que no debe quedarse con las claves).

const script = (): string =>
  join(app.getAppPath(), 'db', 'servidor', 'preparar_servidor.ps1').replace(
    /app\.asar([\\/])/,
    'app.asar.unpacked$1'
  )

// Las claves, cifradas para este usuario, mientras dura la preparacion: si se corta la luz, al volver
// a intentar se usan las mismas
const rutaPendiente = (): string => join(app.getPath('userData'), 'preparacion-servidor.json')

function clavesPendientes(): ClavesServidor | null {
  try {
    const cifrado = JSON.parse(readFileSync(rutaPendiente(), 'utf8')).claves as string
    return JSON.parse(safeStorage.decryptString(Buffer.from(cifrado, 'base64'))) as ClavesServidor
  } catch {
    return null
  }
}

function crearClaves(): ClavesServidor {
  const claves = { postgres: claveNueva(randomInt), conexion: claveNueva(randomInt) }
  mkdirSync(app.getPath('userData'), { recursive: true })
  writeFileSync(
    rutaPendiente(),
    JSON.stringify({ claves: safeStorage.encryptString(JSON.stringify(claves)).toString('base64') })
  )
  return claves
}

// La marca la escribe el script: dice que el PostgreSQL de esta PC lo instalo el
function marca(): { lista: boolean } | null {
  try {
    return JSON.parse(readFileSync(join(carpetaComun(), 'preparacion.json'), 'utf8'))
  } catch {
    return null
  }
}

// Desde donde se instalo el HelpDesk (lo anota el instalador): ahi suelen estar los demas archivos
function instaladorHelpDesk(): string | null {
  try {
    const ruta = readFileSync(join(dirname(process.execPath), 'origen-instalacion.txt'), 'utf16le')
      .replace(/^\uFEFF/, '')
      .trim()
    return ruta || null
  } catch {
    return null
  }
}

let elegido: string | null = null
function instaladorPostgres(): string | null {
  if (elegido && existsSync(elegido)) return elegido
  const origen = instaladorHelpDesk()
  if (!origen) return null
  const carpeta = dirname(origen)
  for (const c of [carpeta, join(carpeta, 'SERVIDOR'), join(carpeta, '..', 'SERVIDOR')]) {
    try {
      const nombre = readdirSync(c).filter(esInstaladorPostgres).sort().pop()
      if (nombre) return join(c, nombre)
    } catch {
      // Esa carpeta no existe o ya no esta la memoria
    }
  }
  return null
}

function hayPostgresInstalado(): boolean {
  const raiz = join(process.env.ProgramFiles ?? 'C:\\Program Files', 'PostgreSQL')
  try {
    return readdirSync(raiz).some((v) => existsSync(join(raiz, v, 'data')))
  } catch {
    return false
  }
}

async function estado(): Promise<EstadoPreparacion> {
  const instalador = instaladorPostgres()
  const aMedias = marca() !== null && clavesPendientes() !== null
  const libre = !marca() && !hayPostgresInstalado() && !(await baseEnEstaPc())
  return {
    disponible: problemaConfig() !== null && (aMedias || libre),
    aMedias,
    instalador: instalador && basename(instalador)
  }
}

let avance: AvancePreparacion | null = null
let trabajando = false
// Al terminar, en esta misma apertura, se puede sacar la copia para las demas PCs sin haber ingresado
let recienPreparada = false

function correr(
  programa: string,
  argumentos: string[]
): Promise<{ codigo: number; salida: string }> {
  return new Promise((resolver) => {
    execFile(programa, argumentos, { windowsHide: true, encoding: 'utf8' }, (err, salida) =>
      resolver({ codigo: err ? Number(err.code) || 1 : 0, salida: salida.trim() })
    )
  })
}

const ordenPowershell = (orden: string): string[] => [
  '-NoProfile',
  '-NonInteractive',
  '-ExecutionPolicy',
  'Bypass',
  '-EncodedCommand',
  Buffer.from(`$ProgressPreference = 'SilentlyContinue'; ${orden}`, 'utf16le').toString('base64')
]

// Corre el script con permiso de administrador (Windows lo pregunta) y sigue su avance
async function correrScript(claves: ClavesServidor): Promise<void> {
  const { salida: usuario } = await correr(
    powershell(),
    ordenPowershell('[Security.Principal.WindowsIdentity]::GetCurrent().User.Value')
  )
  const carpeta = app.getPath('userData')
  const id = randomUUID()
  const pedido = join(carpeta, `preparacion-${id}.pedido`)
  const archivoAvance = join(carpeta, `preparacion-${id}.avance`)
  const leer = (): void => {
    try {
      avance = leerAvance(readFileSync(archivoAvance, 'utf8')) ?? avance
    } catch {
      // Todavia no empieza
    }
  }
  const reloj = setInterval(leer, 500)
  try {
    // En la carpeta de este usuario, que otros no leen; el script lo borra apenas lo lee
    writeFileSync(
      pedido,
      JSON.stringify({ ...claves, usuario, instalador: instaladorPostgres() ?? '' })
    )
    const comillas = (t: string): string => `'${t.replace(/'/g, "''")}'`
    const argumentos = `-NoProfile -ExecutionPolicy Bypass -File "${script()}" -Pedido "${pedido}" -Avance "${archivoAvance}"`
    const { codigo } = await correr(
      powershell(),
      ordenPowershell(
        `try { $p = Start-Process -FilePath ${comillas(powershell())} -ArgumentList ${comillas(argumentos)} -Verb RunAs -WindowStyle Hidden -PassThru -ErrorAction Stop } catch { exit 77 }; $p.WaitForExit(); exit 0`
      )
    )
    leer()
    if (codigo === 77) avance = { paso: 'revisar', estado: 'error', codigo: 'CANCELADO' }
    else if (avance?.estado === 'haciendo')
      avance = { ...avance, estado: 'error', codigo: 'CORTADO' }
  } finally {
    clearInterval(reloj)
    rmSync(pedido, { force: true })
    rmSync(archivoAvance, { force: true })
  }
  if (avance?.estado !== 'listo') {
    anotar(
      'ERROR',
      'preparar servidor',
      `${avance?.paso}: ${avance?.codigo ?? ''} ${avance?.detalle ?? ''}`
    )
    throw new Error(explicarFalla(avance?.codigo))
  }
}

// Con el servidor listo: deja la conexion y la clave de los respaldos para este usuario de Windows
async function guardarConexion(claves: ClavesServidor): Promise<void> {
  const rutaPgpass = join(app.getPath('appData'), 'postgresql', 'pgpass.conf')
  mkdirSync(dirname(rutaPgpass), { recursive: true })
  writeFileSync(
    rutaPgpass,
    conClavePgpass(existsSync(rutaPgpass) ? readFileSync(rutaPgpass, 'utf8') : '', {
      host: '127.0.0.1',
      puerto: 5432,
      usuario: 'postgres',
      clave: claves.postgres
    })
  )
  mkdirSync(dirname(rutaConfig()), { recursive: true })
  writeFileSync(join(dirname(rutaConfig()), 'servidor-ca.crt'), autoridadInicio())
  await guardar({ rol: 'servidor', servidor: '', clave: claves.conexion }, false)
  // Las PCs nuevas encuentran el servidor solo con el HelpDesk abierto: se abre al entrar a Windows
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: true })
}

async function preparar(): Promise<ClavesServidor> {
  if (!problemaConfig()) throw new Error('Esta PC ya está configurada.')
  if (trabajando) throw new Error('La preparación ya está en marcha.')
  trabajando = true
  avance = { paso: 'revisar', estado: 'haciendo' }
  try {
    if (!(await estado()).disponible) throw new Error(explicarFalla('YA_HAY_POSTGRES'))
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('Windows no permite proteger las claves en esta cuenta. Avise a TICs.')
    }
    if (!existsSync(script())) throw new Error(explicarFalla('ARCHIVOS'))
    const claves = clavesPendientes() ?? crearClaves()
    // Si el script ya termino y solo falto guardar la conexion, no se repite
    if (!marca()?.lista) await correrScript(claves)
    await guardarConexion(claves)
    rmSync(rutaPendiente(), { force: true })
    avance = { paso: 'comprobar', estado: 'listo' }
    recienPreparada = true
    anotar('AVISO', 'preparar servidor', 'PC servidor preparada con el asistente.')
    return claves
  } catch (err) {
    avance = { ...(avance ?? { paso: 'revisar' }), estado: 'error' }
    throw err
  } finally {
    trabajando = false
  }
}

// Carpeta para instalar las demas PCs: el instalador y la parte publica de la conexion de este
// servidor. No lleva claves. Devuelve la carpeta, o null si se cancelo.
async function copiaParaClientes(ventana: BrowserWindow | null): Promise<string | null> {
  const origen = instaladorHelpDesk()
  if (!origen || !existsSync(origen)) {
    throw new Error(
      'No se encontró el instalador del HelpDesk. Conecte la memoria desde la que lo instaló y vuelva a intentar.'
    )
  }
  const ca = autoridadInicio()
  const opciones: Electron.OpenDialogOptions = {
    title: 'Elija la memoria USB o la carpeta',
    buttonLabel: 'Guardar aquí',
    properties: ['openDirectory', 'createDirectory']
  }
  const r = ventana
    ? await dialog.showOpenDialog(ventana, opciones)
    : await dialog.showOpenDialog(opciones)
  if (r.canceled || !r.filePaths[0]) return null
  const destino = join(r.filePaths[0], 'HelpDesk para las demas PCs')
  mkdirSync(destino, { recursive: true })
  const copia = join(destino, basename(origen))
  if (copia.toLowerCase() !== origen.toLowerCase()) copyFileSync(origen, copia)
  writeFileSync(
    join(destino, CONEXION_PARA_CLIENTES),
    JSON.stringify({ version: 1, ca }, null, 2) + '\n'
  )
  return destino
}

export function registrarIpcPrepararServidor(): void {
  manejar('preparacion:estado', () => estado())
  manejar('preparacion:avance', () => avance)
  manejar('preparacion:elegir', async (e): Promise<EstadoPreparacion> => {
    if (!problemaConfig()) throw new Error('Esta PC ya está configurada.')
    const ventana = BrowserWindow.fromWebContents(e.sender)
    const opciones: Electron.OpenDialogOptions = {
      title: 'Instalador de PostgreSQL 18',
      filters: [{ name: 'Instalador', extensions: ['exe'] }],
      properties: ['openFile']
    }
    const r = ventana
      ? await dialog.showOpenDialog(ventana, opciones)
      : await dialog.showOpenDialog(opciones)
    if (!r.canceled && r.filePaths[0]) elegido = r.filePaths[0]
    return estado()
  })
  manejar('preparacion:preparar', () => preparar())
  manejar('preparacion:abrir', () => {
    if (!recienPreparada) throw new Error('La preparación todavía no termina.')
    app.relaunch()
    app.exit(0)
  })
  manejar('preparacion:copia', (e) => {
    if (!recienPreparada) exigirAdministrador()
    return copiaParaClientes(BrowserWindow.fromWebContents(e.sender))
  })
}
