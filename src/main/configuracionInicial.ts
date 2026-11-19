import { app, safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { Client } from 'pg'
import { manejar } from './ipcSeguro'
import { anotar } from './registroErrores'
import { problemaConfig, rutaConfig } from './configuracion'
import { buscarServidor } from './buscarServidor'
import type {
  DatosConfiguracion,
  EstadoConfiguracion,
  ResultadoConexion,
  RolPc
} from '../shared/configuracionInicial'

// Configuración inicial (2026-11-19): la primera vez que se abre el HelpDesk en una PC (o si su
// config.json se dañó), en vez de pedir que alguien copie el archivo, se muestra una pantalla que
// pregunta si es PC de técnico o PC servidor, la IP del servidor y la clave de conexión. Prueba la
// conexión y dice en palabras simples qué falla; si conecta, guarda config.json con la clave
// cifrada y vuelve a abrir el HelpDesk.
// El instalador deja el tipo de PC y la IP elegidos en rol-instalacion.json, junto al .exe (sin
// claves: el instalador no puede cifrarlas), y aquí vienen ya marcados.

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

// La PC servidor se conecta a sí misma. Una de técnico, a la IP escrita o, si no se escribió
// (lo normal: nadie en la oficina sabe la IP), a la que se encuentre sola en la red.
async function hostDe(d: DatosConfiguracion): Promise<string | null> {
  if (d.rol === 'servidor') return '127.0.0.1'
  if (d.servidor.trim()) return d.servidor.trim()
  return buscarServidor({ database: BASE, user: USUARIO_APP, password: d.clave, port: PUERTO })
}

// Prueba la conexión: dice a qué servidor se conectó o qué falla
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
    connectionTimeoutMillis: 6000
  })
  try {
    await cliente.connect()
    await cliente.query('SELECT 1')
    return null
  } catch (err) {
    const e = err as { code?: string; message?: string }
    switch (e.code) {
      case '28P01':
        return 'La clave de conexión no es la correcta. Pídala a TICs.'
      case '3D000':
        return `En ${host} no está la base del HelpDesk.`
      case '28000':
        return `El servidor ${host} no deja entrar a esta PC. TICs debe permitir su red en PostgreSQL (pg_hba.conf).`
      case 'ECONNREFUSED':
        return d.rol === 'servidor'
          ? 'En esta PC no está encendido PostgreSQL. Si esta no es la PC servidor, elija "PC de técnico".'
          : `La PC ${host} no responde en el puerto de la base. Revise que sea la PC servidor y que su firewall deje entrar.`
      case 'ENOTFOUND':
        return `No se encontró la PC "${host}" en la red. Revise la IP o el nombre.`
      default:
        return /timeout|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH/i.test(`${e.code} ${e.message}`)
          ? `No se llega a ${host}. Revise el cable de red, que esta PC esté en la red de la oficina y que la PC servidor esté encendida.`
          : `No se pudo conectar: ${e.message ?? e.code ?? 'error desconocido'}`
    }
  } finally {
    cliente.end().catch(() => {})
  }
}

async function guardar(d: DatosConfiguracion): Promise<string> {
  const { falla, servidor } = await probarConexion(d)
  if (falla || !servidor) throw new Error(falla ?? 'No se encontró el servidor.')
  const db: Record<string, unknown> = {
    host: servidor,
    port: PUERTO,
    database: BASE,
    user: USUARIO_APP
  }
  if (safeStorage.isEncryptionAvailable()) {
    db.passwordCifrada = safeStorage.encryptString(d.clave).toString('base64')
  } else {
    // Sin cifrado disponible: igual que antes, en texto (configuracion.ts la cifra cuando pueda)
    db.password = d.clave
  }
  const config: Record<string, unknown> = { db }
  // La PC servidor usa además la conexión "admin" (postgres) para los respaldos y la restauración;
  // su clave no va aquí: la guarda TICs con guardar_clave_postgres.ps1
  if (d.rol === 'servidor') {
    config.admin = { host: '127.0.0.1', port: PUERTO, database: BASE, user: 'postgres' }
  }
  const ruta = rutaConfig()
  mkdirSync(dirname(ruta), { recursive: true })
  // Si había uno dañado, se guarda aparte en vez de borrarlo
  if (existsSync(ruta)) {
    renameSync(ruta, `${ruta}.danado-${new Date().toISOString().slice(0, 19).replace(/:/g, '')}`)
  }
  writeFileSync(ruta, `${JSON.stringify(config, null, 2)}\n`)
  anotar(
    'AVISO',
    'configuración',
    `Configurada como ${d.rol === 'servidor' ? 'PC servidor' : 'PC de técnico'} (${servidor})`
  )
  // Se vuelve a abrir con la configuración nueva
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
  manejar('configuracion:estado', (): EstadoConfiguracion => {
    const problema = problemaConfig()
    return { falta: problema !== null, problema, ...sugerido() }
  })
  // Solo cuando falta la configuración: con una ya hecha, esto no la cambia
  manejar('configuracion:probar', (_e, datos: unknown): Promise<ResultadoConexion> => {
    if (!problemaConfig()) throw new Error('Esta PC ya está configurada.')
    return probarConexion(validar(datos))
  })
  manejar('configuracion:guardar', (_e, datos: unknown): Promise<string> => {
    if (!problemaConfig()) throw new Error('Esta PC ya está configurada.')
    return guardar(validar(datos))
  })
}
