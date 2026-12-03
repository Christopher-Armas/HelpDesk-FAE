import { equipoPorAsignar, equipoPorRegistrar } from './equipoPorRegistrar'

// Servicio sin equipo que eligio la persona (red, impresora compartida u otro): la orden llega
// con esta primera linea en la descripcion, como "Equipo por registrar" (2026-12-02). Sirve para
// que el tecnico lo vea y para proponerle la categoria al solucionar.
export const PREFIJO_SERVICIO = 'Servicio afectado: '

export const SERVICIOS = {
  red: 'Red o internet',
  impresora: 'Impresora compartida',
  otro: 'Otro servicio'
} as const
export type Servicio = keyof typeof SERVICIOS

export const esServicio = (valor: unknown): valor is Servicio =>
  typeof valor === 'string' && Object.prototype.hasOwnProperty.call(SERVICIOS, valor)

export const descripcionConServicio = (servicio: Servicio, descripcion: string): string =>
  `${PREFIJO_SERVICIO}${SERVICIOS[servicio]}\n${descripcion.trim()}`

export function servicioDeDescripcion(descripcion: string | null | undefined): Servicio | null {
  if (!descripcion?.startsWith(PREFIJO_SERVICIO)) return null
  const nombre = descripcion.slice(PREFIJO_SERVICIO.length).split('\n')[0].trim()
  return (Object.keys(SERVICIOS) as Servicio[]).find((s) => SERVICIOS[s] === nombre) ?? null
}

// Categoria que se propone al tecnico (las de la migracion 069). null: que la elija el.
export function categoriaSugerida(ticket: {
  descripcion: string | null
  equipoCodigo: string | null
}): string | null {
  const servicio = servicioDeDescripcion(ticket.descripcion)
  if (servicio === 'red') return 'Red y Conectividad'
  if (servicio === 'impresora') return 'Impresoras y Escáneres'
  if (servicio === 'otro') return 'Software y Sistemas'
  if (
    ticket.equipoCodigo ||
    equipoPorRegistrar(ticket.descripcion) ||
    equipoPorAsignar(ticket.descripcion)
  )
    return 'Equipos de Cómputo'
  return null
}
