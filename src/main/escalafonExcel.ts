import {
  buscarTitulos,
  mensajeSinTitulos,
  revisarFilas,
  type ErrorFilaEscalafon,
  type FilaEscalafon
} from '../shared/escalafon'
import { EXTENSIONES_TABLA, leerTabla } from './tablaExcel'

export const EXTENSIONES_ESCALAFON = EXTENSIONES_TABLA

export interface LecturaEscalafon {
  archivo: string
  filas: FilaEscalafon[]
  errores: ErrorFilaEscalafon[]
}

// Lee el escalafon de un Excel (.xlsx) o de un CSV (Actualizar escalafon, 2026-11-05) y revisa
// cada fila. No toca la base. El archivo lo lee tablaExcel.ts, a prueba de errores.
export async function leerArchivoEscalafon(ruta: string): Promise<LecturaEscalafon> {
  const tabla = await leerTabla(ruta, { buscarTitulos, mensajeSinTitulos, queEs: 'el escalafón' })
  const { validas, errores } = revisarFilas(tabla.datos, tabla.columnas, tabla.primeraFilaDatos)
  return { archivo: tabla.archivo, filas: validas, errores }
}
