import {
  buscarTitulosInventario,
  mensajeSinTitulosInventario,
  revisarInventario,
  type ErrorFilaInventario,
  type FilaInventario
} from '../shared/inventario'
import { leerTabla } from './tablaExcel'

export interface LecturaInventario {
  archivo: string
  filas: FilaInventario[]
  errores: ErrorFilaInventario[]
}

// Lee el inventario de un Excel (.xlsx) o CSV (Cargar inventario, migración 033) y revisa cada fila.
// Con la plantilla de activos de información toma sola la hoja "Equipos Informáticos". No toca la
// base. El archivo lo lee tablaExcel.ts, a prueba de errores, como el escalafón.
export async function leerArchivoInventario(ruta: string): Promise<LecturaInventario> {
  const tabla = await leerTabla(ruta, {
    buscarTitulos: buscarTitulosInventario,
    mensajeSinTitulos: mensajeSinTitulosInventario,
    queEs: 'el inventario'
  })
  const { validas, errores } = revisarInventario(
    tabla.datos,
    tabla.columnas,
    tabla.primeraFilaDatos
  )
  return { archivo: tabla.archivo, filas: validas, errores }
}
