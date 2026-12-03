import dayjs from 'dayjs'
import { ESTADOS, type TicketAtencion } from '../../../shared/tipos'
import { equipoPorDevolver } from '../../../shared/etapas'
import { numeroDelTicket } from '../../../shared/nombres'
import { mensajeErrorConexion } from '../../../shared/erroresConexion'

// Plazo del equipo en TICs (migraciones 005 y 006): cuenta desde que se recibio el equipo, en
// PENDIENTE, EN PROCESO y EN ESPERA. Verde, amarillo y rojo al acercarse al plazo.
// null si no hay equipo en TICs (o si ya se devolvio estando EN ESPERA, 029).
export function semaforo(
  ticket: TicketAtencion,
  diasEspera: number
): { dias: number; color: 'green' | 'gold' | 'red' } | null {
  const abierto = ([ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA] as number[]).includes(
    ticket.estadoId
  )
  if (!abierto || !ticket.equipoRecibidoEn || ticket.equipoDevueltoEn) return null
  // El dia en que se recibio es el dia 1, como los demas plazos (029)
  const pasados = dayjs().diff(dayjs(ticket.equipoRecibidoEn), 'day')
  const faltan = diasEspera - pasados
  return { dias: pasados + 1, color: faltan > 2 ? 'green' : faltan > 0 ? 'gold' : 'red' }
}

// Donde esta el equipo, con las mismas palabras en toda la app,
// para no confundir "nunca dejo equipo" con "lo dejo y ya se lo llevo":
// - Sin equipo: no se dejo en TICs.
// - Equipo en TICs: sigue aqui.
// - Devolver equipo: se cumplio el plazo y sigue aqui (archivado, o EN ESPERA con los 7 dias, 029).
// - Equipo entregado: salio arreglado, al solucionar (013).
// - Equipo devuelto: salio sin solucion (008).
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
  // Colores del tema (variables de antd): se leen igual en claro y en oscuro
  if (!ticket.equipoRecibidoEn) return s('Sin equipo', 'var(--ant-color-text-secondary)', 'default')
  if (ticket.equipoDevueltoEn) {
    return ticket.estadoId === ESTADOS.SOLUCIONADO
      ? s('Equipo entregado', 'var(--ant-color-success-text)', 'green')
      : s('Equipo devuelto', 'var(--ant-color-success-text)', 'green')
  }
  if (equipoPorDevolver(ticket, diasEspera))
    return s('Devolver equipo', 'var(--ant-color-error-text)', 'red', true)
  const abierto = ([ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA] as number[]).includes(
    ticket.estadoId
  )
  return abierto
    ? s('Equipo en TICs', 'var(--ant-color-link)', 'blue')
    : s('Equipo retirado', 'var(--ant-color-text-secondary)', 'default')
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

// N.º del ticket en pantalla: solo el numero si es de este ano ("011"),
// y con el ano si es de otro ("011/2025"), porque la numeracion vuelve a 001 cada ano (034). Los PDF,
// el Excel y los nombres de archivo los arma el proceso principal y siempre llevan el ano.
// Desde la 063 con las siglas del reparto del ticket: "BAMAS-011" (o "BAMAS-011/2025").
export const numeroTicket = (t: { numero: number; anio: number; sigla?: string | null }): string =>
  t.anio === new Date().getFullYear()
    ? `${t.sigla ? `${t.sigla}-` : ''}${String(t.numero).padStart(3, '0')}`
    : numeroDelTicket(t)

// Electron antepone "Error invoking remote method '...': Error:" al mensaje
export const limpiarError = (err: unknown): string =>
  (mensajeErrorConexion(err) ?? (err instanceof Error ? err.message : String(err))).replace(
    /^Error invoking remote method '[^']+': (Error: )?/,
    ''
  )
