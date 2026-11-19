import { Socket } from 'net'
import { networkInterfaces } from 'os'
import { Client } from 'pg'
import { direccionesARevisar, type RedLocal } from '../shared/buscarServidor'

// Buscar la PC servidor en la red (2026-11-19, pedido de Christopher: quienes usan el HelpDesk no
// saben de redes ni de IPs). Dos pasos:
// 1. Se toca la puerta de la base (puerto 5432) en las PCs de la red, muchas a la vez y con poco
//    tiempo de espera: unos segundos para toda la red.
// 2. Las que responden se prueban con la base, el usuario y la clave del HelpDesk: la primera que
//    acepta es el servidor. Así no se confunde con otra PC que tenga PostgreSQL.
// Lo usan la Configuración inicial (si no se escribe la IP) y conexion.ts (si el servidor cambió
// de IP: lo vuelve a encontrar solo).

const PUERTO = 5432
const ESPERA_PUERTA_MS = 700
const A_LA_VEZ = 64

export interface Credenciales {
  database: string
  user: string
  password: string | (() => string | Promise<string>)
  port?: number
}

function puertaAbierta(host: string, puerto: number): Promise<boolean> {
  return new Promise((resolver) => {
    const s = new Socket()
    const terminar = (abierta: boolean): void => {
      s.destroy()
      resolver(abierta)
    }
    s.setTimeout(ESPERA_PUERTA_MS)
    s.once('connect', () => terminar(true))
    s.once('timeout', () => terminar(false))
    s.once('error', () => terminar(false))
    s.connect(puerto, host)
  })
}

async function aceptaLaClave(host: string, c: Credenciales): Promise<boolean> {
  const cliente = new Client({ ...c, host, port: c.port ?? PUERTO, connectionTimeoutMillis: 5000 })
  try {
    await cliente.connect()
    await cliente.query('SELECT 1')
    return true
  } catch {
    return false
  } finally {
    cliente.end().catch(() => {})
  }
}

// Paso 1: qué PCs de la lista tienen la puerta de la base abierta (por tandas, en orden)
export async function pcsConLaBase(lista: string[], puerto = PUERTO): Promise<string[]> {
  const conPuerta: string[] = []
  for (let i = 0; i < lista.length; i += A_LA_VEZ) {
    const tanda = lista.slice(i, i + A_LA_VEZ)
    const abiertas = await Promise.all(tanda.map((ip) => puertaAbierta(ip, puerto)))
    tanda.forEach((ip, j) => abiertas[j] && conPuerta.push(ip))
  }
  return conPuerta
}

// Devuelve la IP del servidor o null si no se encontró. "primero": IPs a probar antes que las
// demás (la que se usaba hasta ahora).
export async function buscarServidor(
  c: Credenciales,
  primero: string[] = []
): Promise<string | null> {
  const redes: RedLocal[] = Object.values(networkInterfaces())
    .flat()
    .filter((r): r is NonNullable<typeof r> => Boolean(r))
    .map((r) => ({
      address: r.address,
      netmask: r.netmask,
      family: String(r.family),
      internal: r.internal
    }))
  const conPuerta = await pcsConLaBase(direccionesARevisar(redes, primero), c.port ?? PUERTO)

  // Paso 2: cuál acepta la base y la clave del HelpDesk
  for (const ip of conPuerta) {
    if (await aceptaLaClave(ip, c)) return ip
  }
  return null
}
