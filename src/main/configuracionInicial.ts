import { app, safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { Client } from 'pg'
import { Socket } from 'net'
import { manejar } from './ipcSeguro'
import { anotar } from './registroErrores'
import { certificadoParaPreparacion, problemaConfig, rutaConfig } from './configuracion'
import { buscarServidor } from './buscarServidor'
import { identificarServidor } from './identidadServidor'
import type {
  DatosConfiguracion,
  EstadoConfiguracion,
  ResultadoConexion,
  RolPc
} from '../shared/configuracionInicial'

// Preparacion reservada al responsable de TICs. Conserva metadata de instalaciones anteriores,
// busca y comprueba la base, recuerda su identidad y guarda la clave protegida en esta PC.
// El personal recibe la computadora ya preparada; no necesita conocer estos datos.

const BASE = 'HelpDesk'
const USUARIO_APP = 'helpdesk_app'
const PUERTO = 5432

function sugerido(): { rol: RolPc | null; servidor: string | null } {
  try {
    const leido = JSON.parse(
      readFileSync(join(dirname(process.execPath), 'rol-instalacion.json'), 'utf8')
    ) as { rol?: string; servidor?: string }
    const rol = leido.rol === 'servidor' || leido.rol === 'tecnico' ? leido.rol : null
    return { rol, servidor: typeof leido.servidor === 'string' ? leido.servidor : null }
  } catch {
    return { rol: null, servidor: null }
  }
}

// Si esta PC tiene la base: PostgreSQL responde en ella misma (127.0.0.1:5432). Asi la PC servidor
// muestra sola la Configuracion inicial de servidor, sin abrir ningun script (las PCs de los
// tecnicos no tienen PostgreSQL). Prueba corta: si no responde en 0,8 s, no es servidor.
export function baseEnEstaPc(): Promise<boolean> {
  return new Promise((resolver) => {
    const s = new Socket()
    const fin = (si: boolean): void => {
      s.destroy()
      resolver(si)
    }
    s.setTimeout(800)
    s.once('connect', () => fin(true))
    s.once('timeout', () => fin(false))
    s.once('error', () => fin(false))
    s.connect(PUERTO, '127.0.0.1')
  })
}

// La conexion automatica para las PCs nuevas queda activada: al abrirse otra vez, el HelpDesk la
// arranca solo (inicioServidor.ts lee este archivo). Si faltara algo (certificados), queda anotado
// en el registro y se ve en Conexiones del HelpDesk; no impide entrar.
function activarConexionAutomatica(): void {
  try {
    writeFileSync(
      join(app.getPath('userData'), 'inicio-servidor.json'),
      JSON.stringify({ activo: true }) + '\n'
    )
  } catch {
    // Se puede activar despues desde Conexiones del HelpDesk
  }
}

// La PC servidor se conecta a si misma. Una de tecnico, a la IP escrita o, si no se escribio
// (lo normal: nadie en la oficina sabe la IP), a la que se encuentre sola en la red.
async function hostDe(d: DatosConfiguracion): Promise<string | null> {
  if (d.rol === 'servidor') return '127.0.0.1'
  if (d.servidor.trim()) return d.servidor.trim()
  return buscarServidor({
    database: BASE,
    user: USUARIO_APP,
    password: d.clave,
    port: PUERTO,
    ssl: certificadoParaPreparacion()?.conexion
  })
}

// Prueba la conexion: dice a que servidor se conecto o que falla
export async function probarConexion(d: DatosConfiguracion): Promise<ResultadoConexion> {
  if (!d.clave) return { falla: 'Escriba la clave de conexión.', servidor: null }
  const host = await hostDe(d)
  if (!host) {
    return {
      falla:
        'No se encontró la PC servidor en la red. Revise que esta PC esté conectada a la red de la oficina (cable o Wi-Fi), que la PC servidor esté encendida y que la clave sea la correcta.',
      servidor: null
    }
  }
  if (!/^[A-Za-z0-9.-]{1,100}$/.test(host)) {
    return { falla: 'La IP escrita no es válida (por ejemplo: 192.168.0.246).', servidor: null }
  }
  return { falla: await probarEn(host, d), servidor: host }
}

async function probarEn(host: string, d: DatosConfiguracion): Promise<string | null> {
  const cliente = new Client({
    host,
    port: PUERTO,
    database: BASE,
    user: USUARIO_APP,
    password: d.clave,
    ssl: certificadoParaPreparacion()?.conexion,
    connectionTimeoutMillis: 6000
  })
  cliente.on('error', () => {})
  try {
    await cliente.connect()
    await identificarServidor(cliente)
    return null
  } catch (err) {
    const e = err as { code?: string; message?: string }
    switch (e.code) {
      case '28P01':
        return 'La clave de conexión no es la correcta. Pídala a TICs.'
      case '3D000':
        return `En ${host} no está la base del HelpDesk.`
      case 'HD_SERVIDOR_INVALIDO':
      case '42P01':
      case '42703':
        return 'Esta computadora no tiene la base del HelpDesk preparada. Solicite ayuda a TICs.'
      case '28000':
        return `El servidor ${host} no deja entrar a esta PC. TICs debe permitir su red en PostgreSQL (pg_hba.conf).`
      case 'ECONNREFUSED':
        return d.rol === 'servidor'
          ? 'No se pudo conectar al equipo principal. Si esta es una computadora de trabajo, elija "Equipo de trabajo".'
          : `La PC ${host} no responde en el puerto de la base. Revise que sea la PC servidor y que su firewall deje entrar.`
      case 'ENOTFOUND':
        return `No se encontró la PC "${host}" en la red. Revise la IP o el nombre.`
      default:
        return /timeout|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH/i.test(`${e.code} ${e.message}`)
          ? `No se llega a ${host}. Revise el cable de red, que esta PC esté en la red de la oficina y que la PC servidor esté encendida.`
          : `No se pudo conectar: ${e.message ?? e.code ?? 'error desconocido'}`
    }
  } finally {
    await cliente.end().catch(() => {})
  }
}

// Con reabrir en false no se vuelve a abrir sola: el asistente muestra antes las claves
export async function guardar(d: DatosConfiguracion, reabrir = true): Promise<string> {
  const { falla, servidor } = await probarConexion(d)
  if (falla || !servidor) throw new Error(falla ?? 'No se encontró el servidor.')
  const db: Record<string, unknown> = {
    host: servidor,
    port: PUERTO,
    database: BASE,
    user: USUARIO_APP
  }
  const certificado = certificadoParaPreparacion()
  if (certificado) db.ssl = certificado.guardado
  const cliente = new Client({
    host: servidor,
    port: PUERTO,
    database: BASE,
    user: USUARIO_APP,
    password: d.clave,
    ssl: certificado?.conexion,
    connectionTimeoutMillis: 5000,
    query_timeout: 5000
  })
  cliente.on('error', () => {})
  try {
    await cliente.connect()
    db.servidorId = await identificarServidor(cliente)
  } finally {
    await cliente.end().catch(() => {})
  }
  if (safeStorage.isEncryptionAvailable()) {
    db.passwordCifrada = safeStorage.encryptString(d.clave).toString('base64')
  } else {
    // Sin cifrado disponible: igual que antes, en texto (configuracion.ts la cifra cuando pueda)
    db.password = d.clave
  }
  const config: Record<string, unknown> = { db }
  // La PC servidor usa ademas la conexion "admin" (postgres) para los respaldos y la restauracion;
  // su clave no va aqui: la guarda el asistente (prepararServidor.ts) o guardar_clave_postgres.ps1
  if (d.rol === 'servidor') {
    config.admin = { host: '127.0.0.1', port: PUERTO, database: BASE, user: 'postgres' }
    activarConexionAutomatica()
  }
  const ruta = rutaConfig()
  mkdirSync(dirname(ruta), { recursive: true })
  // Si habia uno danado, se guarda aparte en vez de borrarlo
  if (existsSync(ruta)) {
    renameSync(ruta, `${ruta}.danado-${new Date().toISOString().slice(0, 19).replace(/:/g, '')}`)
  }
  writeFileSync(ruta, `${JSON.stringify(config, null, 2)}\n`)
  anotar(
    'AVISO',
    'configuración',
    `Configurada como ${d.rol === 'servidor' ? 'PC servidor' : 'PC cliente'} (${servidor})`
  )
  if (!reabrir) return servidor
  // Se vuelve a abrir con la configuracion nueva
  setTimeout(() => {
    app.relaunch()
    app.exit(0)
  }, 1500)
  return servidor
}

function validar(datos: unknown): DatosConfiguracion {
  const d = datos as Partial<DatosConfiguracion> | null
  if (!d || (d.rol !== 'tecnico' && d.rol !== 'servidor')) throw new Error('Elija el tipo de PC.')
  return {
    rol: d.rol,
    servidor: String(d.servidor ?? '').slice(0, 100),
    clave: String(d.clave ?? '').slice(0, 200)
  }
}

export function registrarIpcConfiguracion(): void {
  manejar('configuracion:estado', async (): Promise<EstadoConfiguracion> => {
    const problema = problemaConfig()
    // Sin configuracion: si la base esta en esta PC, es la PC servidor y se muestra su
    // Configuracion inicial (antes habia que abrirla con un script, --preparar-servidor)
    const esServidor = problema !== null && (await baseEnEstaPc())
    const s = sugerido()
    return {
      falta: problema !== null,
      problema,
      manual: app.commandLine.hasSwitch('preparar-servidor') || esServidor,
      ...s,
      rol: esServidor ? 'servidor' : s.rol
    }
  })
  // Solo cuando falta la configuracion: con una ya hecha, esto no la cambia
  manejar('configuracion:probar', (_e, datos: unknown): Promise<ResultadoConexion> => {
    if (!problemaConfig()) throw new Error('Esta PC ya está configurada.')
    return probarConexion(validar(datos))
  })
  manejar('configuracion:guardar', (_e, datos: unknown): Promise<string> => {
    if (!problemaConfig()) throw new Error('Esta PC ya está configurada.')
    return guardar(validar(datos))
  })
}
