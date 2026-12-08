import type { Equipo } from './tipos'

// Pases del personal a otro reparto (075) y deshacer una carga del parque informatico (074)

export type EstadoPase = 'EN TRÁMITE' | 'COMPLETADO' | 'ANULADO'

export interface Pase {
  id: number
  cedula: string
  // Grado y nombres cuando se registro el pase
  persona: string
  origen: string
  destino: string
  // AAAA-MM-DD
  fecha: string
  documento: string | null
  observacion: string | null
  estado: EstadoPase
  registradoPor: string
  creadoEn: string
  cerradoEn: string | null
  cerradoPor: string | null
  motivoCierre: string | null
  // Si la persona sigue vigente en el escalafon
  vigente: boolean
  // Equipos de la institucion que siguen a su nombre y no son del reparto de destino
  pendientes: Equipo[]
}

// Sin cedula, el equipo va a la bodega de TICs
export interface EntregaPase {
  id: number
  cedula?: string
}

export interface PaseNuevo {
  cedula: string
  destinoId: number
  fecha: string
  documento: string
  observacion: string
  equipos: EntregaPase[]
}

export type EleccionEquipo = { accion: 'queda' | 'bodega' | 'entregar'; cedula: string | null }

// Lo que se eligio para cada equipo. null: falta la persona que recibe alguno.
export function entregasDe(
  equipos: { id: number }[],
  elegido: Record<number, EleccionEquipo | undefined>
): EntregaPase[] | null {
  const entregas: EntregaPase[] = []
  for (const { id } of equipos) {
    const e = elegido[id]
    if (!e || e.accion === 'queda') continue
    if (e.accion === 'bodega') entregas.push({ id })
    else if (e.cedula) entregas.push({ id, cedula: e.cedula })
    else return null
  }
  return entregas
}

// Dias desde la fecha del pase; 0 si todavia no llega
export function diasDelPase(fecha: string, hoy = new Date()): number {
  const [a, m, d] = fecha.split('-').map(Number)
  const dias =
    (Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) - Date.UTC(a, m - 1, d)) / 864e5
  return Math.max(0, Math.round(dias))
}

// AAAA-MM-DD de una fecha que existe
export function fechaValida(texto: string): boolean {
  if (!/^20\d\d-\d\d-\d\d$/.test(texto)) return false
  const f = new Date(`${texto}T00:00:00Z`)
  return !Number.isNaN(f.getTime()) && f.toISOString().slice(0, 10) === texto
}

export interface CargaAnterior {
  id: number
  archivo: string
  reparto: string
  administrador: string
  aplicadaEn: string
  nuevos: number
  actualizados: number
  // false: se hizo antes de la 074 y no hay con que deshacerla
  sePuede: boolean
  deshechaEn: string | null
  deshechaPor: string | null
  deshechaMotivo: string | null
}

export interface RevisionDeshacer {
  quitar: number
  devolver: number
  conservar: { equipo: string; motivo: string }[]
}

export interface ResultadoDeshacer {
  quitados: number
  devueltos: number
  conservados: number
}
