import { BrowserWindow } from 'electron'
import { pool } from './db'
import { manejar } from './ipcSeguro'
import { anotar } from './registroErrores'

// Cada cuánto se revisa que el servidor responda
const REVISAR_MS = 10 * 1000

let conectado = true

// Si la base respondió en la última revisión (lo usa restaurar.ts)
export const estaConectado = (): boolean => conectado

// Revisa la conexión con el servidor y avisa a la pantalla cuando se cae o vuelve.
// La pantalla muestra "Sin conexión con el servidor" (AvisoConexion.tsx) en vez de errores técnicos.
// Al volver, manda también 'tickets:cambio' para que las listas y la campana se actualicen solas.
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

  revisar()
  setInterval(revisar, REVISAR_MS)
}
