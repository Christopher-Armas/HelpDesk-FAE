import dayjs from 'dayjs'
import { ESTADOS, type TicketAtencion } from '../../../shared/tipos'
import { equipoPorDevolver } from '../../../shared/etapas'
import { numeroDelTicket } from '../../../shared/nombres'

// Plazo del equipo en TICs (migraciones 005 y 006): cuenta desde que se recibió el equipo, en
// PENDIENTE, EN PROCESO y EN ESPERA. Verde, amarillo y rojo al acercarse al plazo.
// null si no hay equipo en TICs (o si ya se devolvió estando EN ESPERA, 029).
export function semaforo(
  ticket: TicketAtencion,
  diasEspera: number
): { dias: number; color: 'green' | 'gold' | 'red' } | null {
  const abierto = ([ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA] as number[]).includes(
    ticket.estadoId
  )
  if (!abierto || !ticket.equipoRecibidoEn || ticket.equipoDevueltoEn) return null
  // El día en que se recibió es el día 1, como los demás plazos (029)
  const pasados = dayjs().diff(dayjs(ticket.equipoRecibidoEn), 'day')
  const faltan = diasEspera - pasados
  return { dias: pasados + 1, color: faltan > 2 ? 'green' : faltan > 0 ? 'gold' : 'red' }
}

// Dónde está el equipo, con las mismas palabras en toda la app (pedido de Christopher, 2026-11-02),
// para no confundir "nunca dejó equipo" con "lo dejó y ya se lo llevó":
// - Sin equipo: no se dejó en TICs.
// - Equipo en TICs: sigue aquí.
// - Devolver equipo: se cumplió el plazo y sigue aquí (archivado, o EN ESPERA con los 7 días, 029).
// - Equipo entregado: salió arreglado, al solucionar (013).
// - Equipo devuelto: salió sin solución (008).
// - Equipo retirado: ticket cerrado de antes de la 013, sin fecha de salida.
export interface SituacionEquipo {
  texto: string
  // Color de la letra (pantallas) y de la etiqueta (antd)
  letra: string
  etiqueta: string
  urgente: boolean
}

export function situacionEquipo(ticket: TicketAtencion, diasEspera = 7): SituacionEquipo {
  const s = (texto: string, letra: string, etiqueta: string, urgente = false): SituacionEquipo => ({
    texto,
    letra,
    etiqueta,
    urgente
  })
  if (!ticket.equipoRecibidoEn) return s('Sin equipo', 'rgba(0,0,0,0.45)', 'default')
  if (ticket.equipoDevueltoEn) {
    return ticket.estadoId === ESTADOS.SOLUCIONADO
      ? s('Equipo entregado', '#389e0d', 'green')
      : s('Equipo devuelto', '#389e0d', 'green')
  }
  if (equipoPorDevolver(ticket, diasEspera)) return s('Devolver equipo', '#cf1322', 'red', true)
  const abierto = ([ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA] as number[]).includes(
    ticket.estadoId
  )
  return abierto
    ? s('Equipo en TICs', '#0958d9', 'blue')
    : s('Equipo retirado', 'rgba(0,0,0,0.45)', 'default')
}

// Color de la etiqueta de cada estado. Es el mismo en todas las pantallas.
const COLOR_ESTADO: Record<string, string> = {
  // Nombres desde la 040 (antes PENDIENTE y EN PROCESO)
  'ESPERANDO ATENCIÓN': 'gold',
  'SIENDO ATENDIDO': 'blue',
  'EN ESPERA': 'orange',
  ARCHIVADO: 'default',
  SOLUCIONADO: 'green',
  ANULADO: 'red',
  'NO SOLUCIONADO': 'volcano'
}

export const colorEstado = (estado: string): string => COLOR_ESTADO[estado] ?? 'default'

// Formato de fechas en todas las pantallas
export const fechaHora = (fecha: string): string => dayjs(fecha).format('DD/MM/YYYY HH:mm')
export const soloFecha = (fecha: string): string => dayjs(fecha).format('DD/MM/YYYY')

// N.º del ticket en pantalla (pedido de Rosa, 2026-11-12): solo el número si es de este año ("011"),
// y con el año si es de otro ("011/2025"), porque la numeración vuelve a 001 cada año (034). Los PDF,
// el Excel y los nombres de archivo los arma el proceso principal y siempre llevan el año.
export const numeroTicket = (t: { numero: number; anio: number }): string =>
  t.anio === new Date().getFullYear() ? String(t.numero).padStart(3, '0') : numeroDelTicket(t)

// Electron antepone "Error invoking remote method '...': Error:" al mensaje
export const limpiarError = (err: unknown): string =>
  (err instanceof Error ? err.message : String(err)).replace(
    /^Error invoking remote method '[^']+': (Error: )?/,
    ''
  )
