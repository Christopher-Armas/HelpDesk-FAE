import dayjs from 'dayjs'
import { ESTADOS, type TicketAtencion, type TicketConsulta } from '../../../shared/tipos'

// Plazo del equipo en TICs (migraciones 005 y 006): cuenta desde que se recibió el equipo, en
// PENDIENTE, EN PROCESO y EN ESPERA. Verde, amarillo y rojo al acercarse al plazo.
// null si no hay equipo en TICs.
export function semaforo(
  ticket: TicketAtencion,
  diasEspera: number
): { dias: number; color: 'green' | 'gold' | 'red' } | null {
  const abierto = ([ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA] as number[]).includes(
    ticket.estadoId
  )
  if (!abierto || !ticket.equipoRecibidoEn) return null
  const dias = dayjs().diff(dayjs(ticket.equipoRecibidoEn), 'day')
  const faltan = diasEspera - dias
  return { dias, color: faltan > 2 ? 'green' : faltan > 0 ? 'gold' : 'red' }
}

// Si el equipo que se dejó en TICs ya salió (Consulta): entregado al solucionar (013) o devuelto
// sin solución (008). null si no se dejó equipo o si se cerró antes de la migración 013.
export function estadoEquipo(ticket: TicketConsulta): { texto: string; color: string } | null {
  if (!ticket.equipoRecibidoEn) return null
  if (ticket.equipoDevueltoEn) {
    return ticket.estadoId === ESTADOS.SOLUCIONADO
      ? { texto: 'Entregado', color: 'green' }
      : { texto: 'Devuelto', color: 'green' }
  }
  if (ticket.estadoId === ESTADOS.ARCHIVADO) return { texto: 'Por devolver', color: 'red' }
  const abierto = ([ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA] as number[]).includes(
    ticket.estadoId
  )
  return abierto ? { texto: 'En TICs', color: 'blue' } : null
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
export const soloFecha = (fecha: string): string => dayjs(fecha).format('DD/MM/YYYY')

// Número del ticket con al menos 3 cifras: el 1 se muestra 001
export const numeroTicket = (id: number): string => String(id).padStart(3, '0')

// Electron antepone "Error invoking remote method '...': Error:" al mensaje
export const limpiarError = (err: unknown): string =>
  (err instanceof Error ? err.message : String(err)).replace(
    /^Error invoking remote method '[^']+': (Error: )?/,
    ''
  )
