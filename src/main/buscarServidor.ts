import { Socket } from 'net'
import { networkInterfaces } from 'os'
import { Client, type ClientConfig } from 'pg'
import { direccionesARevisar, type RedLocal } from '../shared/buscarServidor'
import { identificarServidor } from './identidadServidor'

// Buscar la PC servidor en la red (2026-11-19, pedido de Christopher: quienes usan el HelpDesk no
// saben de redes ni de IPs). Dos pasos:
// 1. Se toca la puerta de la base (puerto 5432) en las PCs de la red, muchas a la vez y con poco
//    tiempo de espera: unos segundos para toda la red.
// 2. Se comprueban la cuenta, las tablas y la identidad del HelpDesk. Si hay dos servidores
//    candidatos y no hay identidad guardada, no se elige uno al azar.
// Lo usan la Configuracion inicial (si no se escribe la IP) y conexion.ts (si el servidor cambio
// de IP: lo vuelve a encontrar solo).

const PUERTO = 5432
const ESPERA_PUERTA_MS = 700
const A_LA_VEZ = 16
const MAX_DIRECCIONES = 512
const TIEMPO_BUSQUEDA_MS = 30_000

export interface Credenciales {
  database: string
  user: string
  password: string | (() => string | Promise<string>)
  port?: number
  ssl?: ClientConfig['ssl']
  servidorId?: string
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
  const { servidorId, ...credenciales } = c
  const cliente = new Client({
    ...credenciales,
    host,
    port: c.port ?? PUERTO,
    connectionTimeoutMillis: 3000,
    query_timeout: 5000,
    statement_timeout: 5000,
    application_name: 'HelpDesk busqueda'
  })
  cliente.on('error', () => {})
  try {
    await cliente.connect()
    const id = await identificarServidor(cliente)
    return !servidorId || id === servidorId
  } catch {
    return false
  } finally {
    await cliente.end().catch(() => {})
  }
}

// Paso 1: que PCs de la lista tienen la puerta de la base abierta (por tandas, en orden)
export async function pcsConLaBase(lista: string[], puerto = PUERTO): Promise<string[]> {
  const conPuerta: string[] = []
  for (let i = 0; i < lista.length; i += A_LA_VEZ) {
    const tanda = lista.slice(i, i + A_LA_VEZ)
    const abiertas = await Promise.all(tanda.map((ip) => puertaAbierta(ip, puerto)))
    tanda.forEach((ip, j) => abiertas[j] && conPuerta.push(ip))
  }
  return conPuerta
}

// Devuelve la IP del servidor o null si no se encontro. "primero": IPs a probar antes que las
// demas (la que se usaba hasta ahora).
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
  // No se recorre Internet. Se limita la busqueda a direcciones privadas de la red local.
  const esPrivada = (ip: string): boolean => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
  // La base puede estar en esta misma PC. Las direcciones de red propias se omiten en el
  // generador, por lo que se incluye loopback una vez y se valida igual que las demas.
  const candidatas = [
    '127.0.0.1',
    ...direccionesARevisar(
      redes.filter((r) => esPrivada(r.address)),
      primero
    ).filter((ip) => esPrivada(ip) && ip !== '127.0.0.1')
  ]
  // Sin identidad no se puede descartar un segundo servidor en una red que quedo sin revisar.
  if (!c.servidorId && candidatas.length > MAX_DIRECCIONES) return null
  const lista = candidatas.slice(0, MAX_DIRECCIONES)
  const limite = Date.now() + TIEMPO_BUSQUEDA_MS
  let encontrado: string | null = null
  for (let i = 0; i < lista.length; i += A_LA_VEZ) {
    if (Date.now() >= limite) return null
    const abiertas = await pcsConLaBase(lista.slice(i, i + A_LA_VEZ), c.port ?? PUERTO)
    for (const ip of abiertas) {
      if (Date.now() >= limite) return null
      if (!(await aceptaLaClave(ip, c))) continue
      if (Date.now() >= limite) return null
      if (c.servidorId) return ip
      if (encontrado) return null
      encontrado = ip
    }
  }
  return encontrado
}
