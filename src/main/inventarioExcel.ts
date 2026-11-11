import { elegirTitulos } from '../shared/inventario'
import { leerHojas } from './tablaExcel'

export interface LecturaInventario {
  archivo: string
  // La fila de títulos tal como está en el archivo
  titulos: string[]
  // Las filas de debajo de los títulos y el número de fila (como lo ve el usuario) de la primera
  datos: string[][]
  primeraFilaDatos: number
}

// Lee el inventario de un Excel (.xlsx) o CSV (Cargar inventario, migraciones 033 y 035). Desde la
// 035 el archivo puede tener cualquier título: se busca sola la fila de títulos (en cualquier
// hoja) y después el administrador relaciona cada columna con su dato. No toca la base.
export async function leerArchivoInventario(ruta: string): Promise<LecturaInventario> {
  const { archivo, hojas } = await leerHojas(ruta)
  const elegida = elegirTitulos(hojas)
  if (!elegida) {
    throw new Error(
      'No se encontró una fila de títulos: el archivo debe tener arriba una fila con el nombre de cada columna.'
    )
  }
  const datos = hojas[elegida.hoja].slice(elegida.fila + 1)
  if (!datos.some((f) => f.some((v) => String(v ?? '').trim()))) {
    throw new Error('El archivo tiene los títulos pero ninguna fila de datos debajo.')
  }
  return {
    archivo,
    titulos: elegida.titulos,
    datos,
    // elegida.fila empieza en 0: los títulos están en la fila fila+1 y los datos en la siguiente
    primeraFilaDatos: elegida.fila + 2
  }
}
