import { BrowserWindow } from 'electron'
import { Client } from 'pg'
import { configDb } from './db'

// Escucha los avisos de la base (pg_notify en el trigger tickets_despues) y los reenvia a las
// ventanas. Asi la lista de Atencion y la campana se actualizan solas cuando otra PC registra o
// cambia un ticket. Si la conexion se cae, reintenta cada 5 segundos.
export function escucharAvisos(): void {
  let cliente: Client | null = null
  let reintento: NodeJS.Timeout | null = null

  function reintentar(): void {
    if (reintento) return
    cliente?.removeAllListeners()
    cliente?.end().catch(() => {})
    cliente = null
    reintento = setTimeout(() => {
      reintento = null
      void conectar()
    }, 5000)
  }

  async function conectar(): Promise<void> {
    cliente = new Client({ ...configDb, connectionTimeoutMillis: 5000 })
    cliente.on('notification', (aviso) => {
      for (const ventana of BrowserWindow.getAllWindows()) {
        ventana.webContents.send('tickets:cambio', aviso.payload)
      }
    })
    cliente.on('error', reintentar)
    cliente.on('end', reintentar)
    try {
      await cliente.connect()
      await cliente.query('LISTEN tickets_cambios')
    } catch {
      reintentar()
    }
  }

  void conectar()
}
