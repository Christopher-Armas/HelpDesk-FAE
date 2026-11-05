import ExcelJS from 'exceljs'
import { readFile } from 'fs/promises'
import { basename } from 'path'
import { esExcel, leerCsv, textoDeCsv } from '../shared/csv'
import {
  columnasCompletas,
  columnasDe,
  columnasQueFaltan,
  revisarFilas,
  type Columnas,
  type ErrorFilaEscalafon,
  type FilaEscalafon
} from '../shared/escalafon'

// Los títulos están en las primeras filas (el Excel del 22-dic-2025 los tiene en la fila 4, debajo
// de "FUERZA AÉREA ECUATORIANA" y "ESCALAFÓN...")
const FILAS_PARA_BUSCAR_TITULOS = 20

export interface LecturaEscalafon {
  archivo: string
  filas: FilaEscalafon[]
  errores: ErrorFilaEscalafon[]
}

// El valor de una celda como texto, sea número, texto con formato, fórmula o fecha
function textoCelda(valor: ExcelJS.CellValue): string {
  if (valor === null || valor === undefined) return ''
  if (typeof valor === 'number' || typeof valor === 'string' || typeof valor === 'boolean') {
    return String(valor)
  }
  if (valor instanceof Date) return valor.toISOString().slice(0, 10)
  if ('richText' in valor) return valor.richText.map((t) => t.text).join('')
  if ('result' in valor) return textoCelda(valor.result as ExcelJS.CellValue)
  if ('text' in valor) return String(valor.text)
  return ''
}

// Junta las filas del archivo (Excel o CSV) y busca los títulos en las primeras filas.
// agregar() recibe cada fila con su número (desde 1), como la ve el usuario.
function nuevaLectura(): {
  agregar: (numero: number, valores: string[]) => void
  terminar: (ruta: string) => LecturaEscalafon
} {
  const datos: string[][] = []
  let columnas: Columnas | null = null
  let filaTitulos = 0
  let primeraFilaDatos = 0

  return {
    agregar(numero, valores) {
      if (columnas) {
        // Si faltan filas en medio, se rellenan vacías para que los números de fila coincidan
        while (primeraFilaDatos + datos.length < numero) datos.push([])
        datos.push(valores)
      } else if (numero <= FILAS_PARA_BUSCAR_TITULOS) {
        const encontradas = columnasDe(valores)
        if (columnasCompletas(encontradas)) {
          columnas = encontradas
          filaTitulos = numero
          primeraFilaDatos = numero + 1
        }
      }
    },
    terminar(ruta) {
      if (!columnas) {
        throw new Error(
          `No se encontraron los títulos del escalafón en las primeras ${FILAS_PARA_BUSCAR_TITULOS} filas. ` +
            `Debe tener las columnas ${columnasQueFaltan({}).join(', ')} (y, si hay, TELEF.).`
        )
      }
      const { validas, errores } = revisarFilas(datos, columnas, filaTitulos + 1)
      return { archivo: basename(ruta), filas: validas, errores }
    }
  }
}

// Lee la primera hoja del Excel por partes (8.113 filas en medio segundo; leerlo entero tardaba
// minutos).
async function leerExcel(ruta: string): Promise<LecturaEscalafon> {
  const lector = new ExcelJS.stream.xlsx.WorkbookReader(ruta, {
    sharedStrings: 'cache',
    styles: 'ignore',
    hyperlinks: 'ignore',
    worksheets: 'emit'
  })
  const lectura = nuevaLectura()
  for await (const hoja of lector) {
    for await (const fila of hoja) {
      // values empieza en la columna 1 y puede tener huecos: Array.from los vuelve celdas vacías
      lectura.agregar(
        fila.number,
        Array.from(fila.values as ExcelJS.CellValue[], textoCelda).slice(1)
      )
    }
    // Solo la primera hoja
    break
  }
  return lectura.terminar(ruta)
}

// Lee el escalafón y revisa cada fila. No toca la base. El tipo se reconoce por el contenido y no
// por el nombre: a veces llega un CSV con el nombre terminado en .xlsx.
export async function leerExcelEscalafon(ruta: string): Promise<LecturaEscalafon> {
  const bytes = await readFile(ruta)
  if (esExcel(bytes)) return leerExcel(ruta)
  const lectura = nuevaLectura()
  leerCsv(textoDeCsv(bytes)).forEach((valores, i) => lectura.agregar(i + 1, valores))
  return lectura.terminar(ruta)
}
