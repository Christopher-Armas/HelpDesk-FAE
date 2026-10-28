import { ipcMain } from 'electron'
import { hostname } from 'os'
import { ticketPorNumero } from '../datos/consulta'
import { corregirTrabajo, reactivar } from '../datos/modificacion'
import type { DatosReactivar, TicketConsulta } from '../../shared/tipos'

// Los datos se vuelven a validar aquí: no se confía solo en la pantalla
function entero(valor: unknown, que: string): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Falta ${que}.`)
  return n
}

function texto(valor: unknown, que: string): string {
  const t = String(valor ?? '').trim()
  if (!t) throw new Error(`Escriba ${que}.`)
  return t
}

const opcional = (valor: unknown): string | null => String(valor ?? '').trim() || null

export function registrarIpcModificacion(): void {
  ipcMain.handle('modificacion:orden', (_e, id: unknown): Promise<TicketConsulta | null> =>
    ticketPorNumero(entero(id, 'el número'))
  )

  ipcMain.handle('modificacion:corregir', (_e, id: unknown, trabajo: unknown) =>
    corregirTrabajo(hostname(), entero(id, 'el ticket'), texto(trabajo, 'el trabajo realizado'))
  )

  ipcMain.handle('modificacion:reactivar', (_e, id: unknown, datos: DatosReactivar) =>
    reactivar(hostname(), entero(id, 'el ticket'), {
      motivo: texto(datos?.motivo, 'por qué se reactiva'),
      tecnicoId: datos?.tecnicoId == null ? null : entero(datos.tecnicoId, 'el técnico'),
      entregadoPor: opcional(datos?.entregadoPor),
      modelo: opcional(datos?.modelo)
    })
  )
}
