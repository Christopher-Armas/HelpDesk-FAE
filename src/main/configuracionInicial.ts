import { app, safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { Client } from 'pg'
import { manejar } from './ipcSeguro'
import { anotar } from './registroErrores'
import { problemaConfig, rutaConfig } from './configuracion'
import type { DatosConfiguracion, EstadoConfiguracion, RolPc } from '../shared/configuracionInicial'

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

const hostDe = (d: DatosConfiguracion): string =>
  d.rol === 'servidor' ? '127.0.0.1' : d.servidor.trim()

// Prueba la conexión con los datos escritos. Devuelve null si conecta, o qué falla.
export async function probarConexion(d: DatosConfiguracion): Promise<string | null> {
  const host = hostDe(d)
  if (!/^[A-Za-z0-9.-]{1,100}$/.test(host)) {
    return 'Escriba la IP de la PC servidor (por ejemplo, 192.168.0.246) o su nombre en la red.'
  }
  if (!d.clave) return 'Escriba la clave de conexión.'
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

async function guardar(d: DatosConfiguracion): Promise<void> {
  const falla = await probarConexion(d)
  if (falla) throw new Error(falla)
  const db: Record<string, unknown> = {
    host: hostDe(d),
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
    `Configurada como ${d.rol === 'servidor' ? 'PC servidor' : 'PC de técnico'} (${hostDe(d)})`
  )
  // Se vuelve a abrir con la configuración nueva
  setTimeout(() => {
    app.relaunch()
    app.exit(0)
  }, 800)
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
  manejar('configuracion:probar', (_e, datos: unknown): Promise<string | null> => {
    if (!problemaConfig()) throw new Error('Esta PC ya está configurada.')
    return probarConexion(validar(datos))
  })
  manejar('configuracion:guardar', (_e, datos: unknown): Promise<void> => {
    if (!problemaConfig()) throw new Error('Esta PC ya está configurada.')
    return guardar(validar(datos))
  })
}
