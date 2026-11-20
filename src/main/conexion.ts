import { BrowserWindow } from 'electron'
import type { PoolConfig } from 'pg'
import { configDb, pool } from './db'
import { guardarHostServidor } from './configuracion'
import { buscarServidor } from './buscarServidor'
import { manejar } from './ipcSeguro'
import { anotar, anotarError } from './registroErrores'

// Cada cuanto se revisa que el servidor responda
const REVISAR_MS = 10 * 1000

let conectado = true

// Si el servidor no responde 3 veces seguidas (30 s), se lo busca en la red por si cambio de IP
// (2026-11-19: el router puede darle otra y nadie en la oficina sabe cambiarla). Como mucho una
// busqueda cada 2 minutos. No se busca si el servidor es esta misma PC (127.0.0.1).
const FALLAS_PARA_BUSCAR = 3
const ENTRE_BUSQUEDAS_MS = 2 * 60 * 1000
let fallasSeguidas = 0
let ultimaBusqueda = 0
let buscando = false

async function buscarSiCambioDeIp(): Promise<void> {
  const host = String(configDb.host ?? '')
  if (buscando || !host || host === '127.0.0.1' || host === 'localhost') return
  if (fallasSeguidas < FALLAS_PARA_BUSCAR || Date.now() - ultimaBusqueda < ENTRE_BUSQUEDAS_MS)
    return
  buscando = true
  ultimaBusqueda = Date.now()
  try {
    const nueva = await buscarServidor(
      {
        database: String(configDb.database),
        user: String(configDb.user),
        password: configDb.password as string | (() => string),
        port: Number(configDb.port ?? 5432)
      },
      [host]
    )
    if (nueva && nueva !== host) {
      // Las conexiones nuevas van a la IP nueva (el pool y los avisos en tiempo real usan estos datos)
      configDb.host = nueva
      ;(pool as unknown as { options: PoolConfig }).options.host = nueva
      guardarHostServidor(nueva)
      anotar(
        'AVISO',
        'conexión',
        `El servidor cambió de IP (de ${host} a ${nueva}): se encontró solo en la red`
      )
    }
  } catch {
    // Se intenta otra vez mas tarde
  } finally {
    buscando = false
  }
}

// Si la base respondio en la ultima revision (lo usa restaurar.ts)
export const estaConectado = (): boolean => conectado

// Revisa la conexion con el servidor y avisa a la pantalla cuando se cae o vuelve.
// La pantalla muestra "Sin conexion con el servidor" (AvisoConexion.tsx) en vez de errores tecnicos.
// Al volver, manda tambien 'tickets:cambio' para que las listas y la campana se actualicen solas.
export function vigilarConexion(): void {
  manejar('conexion:estado', (): boolean => conectado)

  const revisar = async (): Promise<void> => {
    let ahora: boolean
    try {
      await pool.query('SELECT 1')
      ahora = true
    } catch {
      ahora = false
    }
    fallasSeguidas = ahora ? 0 : fallasSeguidas + 1
    if (!ahora) void buscarSiCambioDeIp()
    if (ahora === conectado) return
    conectado = ahora
    anotar(
      'AVISO',
      'conexión',
      conectado ? 'Volvió la conexión con la base' : 'Se perdió la conexión con la base'
    )
    for (const ventana of BrowserWindow.getAllWindows()) {
      ventana.webContents.send('conexion:cambio', conectado)
      if (conectado) ventana.webContents.send('tickets:cambio', null)
    }
  }

  const revisarConRegistro = (): void => {
    void revisar().catch((err) => anotarError('vigilar conexión', err))
  }
  revisarConRegistro()
  setInterval(revisarConRegistro, REVISAR_MS)
}
