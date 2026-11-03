import type { ColumnsType } from 'antd/es/table'
import type { Dayjs } from 'dayjs'
import { ESTADOS, type TicketConsulta } from '../../../../../shared/tipos'

// Lo que Reportes.tsx le pasa a sus vistas: VistaPasos (Reporte personalizado) y VistaAnulados.
// Dicen en palabras lo que lleva el archivo antes de exportarlo. Los reportes por mes y por
// trimestre (VistaEstados) se reemplazaron por el informe con cifras el 2026-11-03.
export interface PropsVista {
  titulo: string
  fechas: [Dayjs, Dayjs]
  setFechas: (f: [Dayjs, Dayjs]) => void
  periodos: { label: string; value: [Dayjs, Dayjs] }[]
  todos: TicketConsulta[]
  cargando: boolean
  columnas: ColumnsType<TicketConsulta>
  guardando: 'excel' | 'pdf' | null
  exportar: (que: 'excel' | 'pdf', lista: TicketConsulta[], linea: string) => Promise<void>
}

// Valor del filtro para "sin categoría" o "sin técnico" (tickets que todavía no lo tienen)
export const SIN = '(sin asignar)'

// Estados con el nombre de la base: EN_PROCESO se muestra "EN PROCESO"
export const ESTADOS_LISTA = Object.entries(ESTADOS).map(([clave, id]) => ({
  id,
  nombre: clave.replace('_', ' ')
}))

// Opción "Todos" de un filtro: es no filtrar (2026-11-03, se podía confundir con "sin asignar")
export const TODOS = '(todos)'

// Opciones de un filtro con los valores que tienen los tickets del rango, en orden alfabético.
// "todos" (si se pasa) va primero; los tickets que todavía no lo tienen van al final con "sin",
// por ejemplo "Sin técnico asignado" (pedido de Christopher, 2026-11-03).
export function opciones(
  valores: (string | null)[],
  sin: string,
  todos?: string
): { value: string; label: string }[] {
  const nombres = [...new Set(valores.filter((v): v is string => v !== null))].sort((a, b) =>
    a.localeCompare(b)
  )
  return [
    ...(todos ? [{ value: TODOS, label: todos }] : []),
    ...nombres.map((v) => ({ value: v, label: v })),
    ...(valores.includes(null) ? [{ value: SIN, label: sin }] : [])
  ]
}

// Estados vacío = todos
export interface Filtro {
  estados: number[]
  categoria?: string
  tecnico?: string
}

export function aplicar(todos: TicketConsulta[], f: Filtro): TicketConsulta[] {
  return todos.filter(
    (t) =>
      (f.estados.length === 0 || f.estados.includes(t.estadoId)) &&
      (f.categoria === undefined || (t.categoria ?? SIN) === f.categoria) &&
      (f.tecnico === undefined || (t.tecnico ?? SIN) === f.tecnico)
  )
}

// Lo que lleva el archivo, en palabras: "SOLUCIONADO · técnico X" o "todos los estados"
export function queLleva(f: Filtro): string {
  const estados =
    f.estados.length === 0
      ? 'todos los estados'
      : ESTADOS_LISTA.filter((e) => f.estados.includes(e.id))
          .map((e) => e.nombre)
          .join(', ')
  return [
    estados,
    f.categoria && (f.categoria === SIN ? 'sin categoría' : `categoría ${f.categoria}`),
    f.tecnico && (f.tecnico === SIN ? 'sin técnico asignado' : `técnico ${f.tecnico}`)
  ]
    .filter(Boolean)
    .join(' · ')
}

// Línea del encabezado del Excel y del PDF: título, periodo y lo que se eligió
export function lineaArchivo(p: PropsVista, f: Filtro): string {
  const [desde, hasta] = p.fechas
  return [
    p.titulo,
    `Del ${desde.format('DD/MM/YYYY')} al ${hasta.format('DD/MM/YYYY')}`,
    `Estados: ${queLleva({ estados: f.estados })}`,
    f.categoria && `Categoría: ${f.categoria === SIN ? 'sin categoría' : f.categoria}`,
    f.tecnico && `Técnico: ${f.tecnico === SIN ? 'sin técnico asignado' : f.tecnico}`
  ]
    .filter(Boolean)
    .join(' · ')
}
