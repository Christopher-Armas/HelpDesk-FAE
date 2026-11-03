import { type Dayjs } from 'dayjs'

// Trimestre calendario del cierre del menu (2026-11-01): enero-marzo, abril-junio, julio-septiembre
// u octubre-diciembre. Vive fuera de Reportes para que el componente solo exporte componentes
// (fast-refresh) y para probar sus bordes (fin de mes, fin de trimestre, cambio de anio).
export function rangoTrimestre(fecha: Dayjs): [Dayjs, Dayjs] {
  const inicio = fecha.startOf('month').month(Math.floor(fecha.month() / 3) * 3)
  return [inicio, inicio.add(2, 'month').endOf('month')]
}
