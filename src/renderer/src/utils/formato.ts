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

// Número del ticket con al menos 3 cifras: 1 → 001
export const numeroTicket = (id: number): string => String(id).padStart(3, '0')

// Electron antepone "Error invoking remote method '...': Error:" al mensaje
export const limpiarError = (err: unknown): string =>
  (err instanceof Error ? err.message : String(err)).replace(
    /^Error invoking remote method '[^']+': (Error: )?/,
    ''
  )
