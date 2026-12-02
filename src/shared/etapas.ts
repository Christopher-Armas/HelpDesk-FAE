import { ESTADOS } from './tipos'

// Plazos de cada estado (migracion 029), con las mismas cuentas que la base:
// - Equipo en TICs: 7 dias (dias_espera). En PENDIENTE y EN PROCESO, al vencer se archiva; en
//   EN ESPERA el ticket sigue esperando, pero el equipo se devuelve.
// - EN ESPERA: 30 dias desde que entro en espera (fin_espera_repuesto). Al vencer se archiva.
// - ARCHIVADO: 3 meses (fin_archivado). Al vencer, NO SOLUCIONADO.

const DIA_MS = 24 * 60 * 60 * 1000

// Suma meses como PostgreSQL: si el dia no existe en el mes de llegada, queda en su ultimo dia
// (31 de enero mas un mes es el 28 o 29 de febrero)
export function sumarMeses(fecha: Date, meses: number): Date {
  const nueva = new Date(fecha)
  const dia = nueva.getDate()
  nueva.setDate(1)
  nueva.setMonth(nueva.getMonth() + meses)
  const ultimo = new Date(nueva.getFullYear(), nueva.getMonth() + 1, 0).getDate()
  nueva.setDate(Math.min(dia, ultimo))
  return nueva
}

export interface PasoDePlazo {
  // Dia o mes en que va, desde 1 (nunca pasa del total)
  actual: number
  total: number
  // Cuando termina el plazo
  fin: Date
  vencido: boolean
}

// "Dia N de 30": el dia en que empieza es el dia 1
export function diaDePlazo(
  desde: string | Date,
  dias: number,
  ahora: Date = new Date()
): PasoDePlazo {
  const inicio = new Date(desde)
  const fin = new Date(inicio.getTime() + dias * DIA_MS)
  const pasados = Math.floor((ahora.getTime() - inicio.getTime()) / DIA_MS)
  return {
    actual: Math.min(Math.max(pasados + 1, 1), Math.max(dias, 1)),
    total: dias,
    fin,
    vencido: ahora >= fin
  }
}

// "Mes N de 3": el mes en que empieza es el mes 1
export function mesDePlazo(
  desde: string | Date,
  meses: number,
  ahora: Date = new Date()
): PasoDePlazo {
  const inicio = new Date(desde)
  const fin = sumarMeses(inicio, meses)
  let pasados = 0
  while (pasados < meses && sumarMeses(inicio, pasados + 1) <= ahora) pasados++
  return {
    actual: Math.min(pasados + 1, Math.max(meses, 1)),
    total: meses,
    fin,
    vencido: ahora >= fin
  }
}

// Color de un plazo: verde con tiempo, amarillo en el ultimo sexto, rojo vencido
export function colorDePlazo(paso: PasoDePlazo): 'green' | 'gold' | 'red' {
  if (paso.vencido) return 'red'
  return paso.total - paso.actual >= Math.max(1, Math.round(paso.total / 6)) ? 'green' : 'gold'
}

// Hay que devolver el equipo: sigue en TICs y el ticket esta ARCHIVADO, NO SOLUCIONADO (cerrado
// por fin de ano con el equipo todavia en TICs, migracion 031) o EN ESPERA con los 7 dias cumplidos
export function equipoPorDevolver(
  ticket: {
    estadoId: number
    equipoRecibidoEn: string | null
    equipoDevueltoEn: string | null
  },
  diasEspera: number,
  ahora: Date = new Date()
): boolean {
  if (!ticket.equipoRecibidoEn || ticket.equipoDevueltoEn) return false
  if (ticket.estadoId === ESTADOS.ARCHIVADO || ticket.estadoId === ESTADOS.NO_SOLUCIONADO)
    return true
  return (
    ticket.estadoId === ESTADOS.EN_ESPERA &&
    diaDePlazo(ticket.equipoRecibidoEn, diasEspera, ahora).vencido
  )
}

// Plazo en palabras (pulido 4, 2026-11-30): cuenta dias de calendario entre hoy y el fin del plazo,
// para que no haya que restar fechas. "hoy", "mañana", "en 18 días", "ayer", "hace 3 días".
export function diasHasta(fin: Date, ahora: Date = new Date()): number {
  const a = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
  const b = new Date(fin.getFullYear(), fin.getMonth(), fin.getDate())
  return Math.round((b.getTime() - a.getTime()) / DIA_MS)
}

export function cuandoEnPalabras(fin: Date, ahora: Date = new Date()): string {
  const d = diasHasta(fin, ahora)
  if (d === 0) return 'hoy'
  if (d === 1) return 'mañana'
  if (d === -1) return 'ayer'
  return d > 0 ? `en ${d} días` : `hace ${-d} días`
}
