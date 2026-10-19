import dayjs from 'dayjs'
import type { TicketAtencion } from '../../../shared/tipos'

// Días que lleva en espera y color del semáforo: verde, amarillo y rojo al acercarse al plazo
export function semaforo(
  ticket: TicketAtencion,
  diasEspera: number
): { dias: number; color: 'green' | 'gold' | 'red' } {
  const dias = ticket.enEsperaDesde ? dayjs().diff(dayjs(ticket.enEsperaDesde), 'day') : 0
  const faltan = diasEspera - dias
  return { dias, color: faltan > 2 ? 'green' : faltan > 0 ? 'gold' : 'red' }
}

// Color de la etiqueta de cada estado. Es el mismo en todas las pantallas.
const COLOR_ESTADO: Record<string, string> = {
  PENDIENTE: 'gold',
  'EN PROCESO': 'blue',
  'EN ESPERA': 'orange',
  ARCHIVADO: 'default',
  SOLUCIONADO: 'green',
  ANULADO: 'red'
}

export const colorEstado = (estado: string): string => COLOR_ESTADO[estado] ?? 'default'

// Formato de fechas en todas las pantallas
export const fechaHora = (fecha: string): string => dayjs(fecha).format('DD/MM/YYYY HH:mm')

// Número del ticket con al menos 3 cifras: 1 → 001
export const numeroTicket = (id: number): string => String(id).padStart(3, '0')

// Electron antepone "Error invoking remote method '...': Error:" al mensaje
export const limpiarError = (err: unknown): string =>
  (err instanceof Error ? err.message : String(err)).replace(
    /^Error invoking remote method '[^']+': (Error: )?/,
    ''
  )
