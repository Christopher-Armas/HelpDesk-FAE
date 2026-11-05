import ExcelJS from 'exceljs'
import { open, readFile, stat } from 'fs/promises'
import { basename, extname } from 'path'
import { decodificarCsv, leerCsv } from '../shared/csv'
import {
  buscarTitulos,
  FILAS_PARA_BUSCAR_TITULOS,
  mensajeSinTitulos,
  revisarFilas,
  type BusquedaTitulos,
  type Columnas,
  type ErrorFilaEscalafon,
  type FilaEscalafon
} from '../shared/escalafon'

// El escalafón tiene unas 8.000 filas (menos de 2 MB). Más grande, es otro archivo.
const TAMANO_MAXIMO = 30 * 1024 * 1024
const FILAS_MAXIMAS = 100000

export const EXTENSIONES_ESCALAFON = ['xlsx', 'csv']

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

// Lee el escalafón de un Excel (.xlsx) o de un CSV (Actualizar escalafón, 2026-11-05) y revisa
// cada fila. No toca la base. Los errores salen con palabras para el administrador, no técnicas.
export async function leerArchivoEscalafon(ruta: string): Promise<LecturaEscalafon> {
  const extension = extname(ruta).slice(1).toLowerCase()
  if (![...EXTENSIONES_ESCALAFON, 'xls'].includes(extension)) {
    throw new Error('El archivo debe ser un Excel (.xlsx) o un CSV (.csv).')
  }

  try {
    const { size } = await stat(ruta)
    if (size === 0) throw new Error('El archivo está vacío.')
    if (size > TAMANO_MAXIMO) {
      throw new Error('El archivo es demasiado grande para ser el escalafón (más de 30 MB).')
    }
    // El tipo se reconoce por el contenido y no por el nombre (idea de Rosa, 2026-11-05): a veces
    // llega un CSV con el nombre terminado en .xlsx, o un .xls con el nombre cambiado
    const tipo = await tipoPorContenido(ruta)
    if (tipo === 'xls') {
      throw new Error(
        'Es un Excel antiguo (.xls). Ábralo en Excel y use "Guardar como" "Libro de Excel (.xlsx)" o "CSV".'
      )
    }
    const { titulos, datos, primeraFilaDatos } =
      tipo === 'xlsx' ? await leerXlsxEscalafon(ruta) : await leerCsvEscalafon(ruta)
    if (!titulos.encontrada) throw new Error(mensajeSinTitulos(titulos))
    if (datos.length > FILAS_MAXIMAS) {
      throw new Error(`El archivo tiene más de ${FILAS_MAXIMAS} filas: no parece el escalafón.`)
    }
    const { validas, errores } = revisarFilas(datos, titulos.columnas, primeraFilaDatos)
    return { archivo: basename(ruta), filas: validas, errores }
  } catch (err) {
    throw new Error(mensajeClaro(err))
  }
}

// Un .xlsx es un ZIP por dentro y empieza con "PK"; un .xls antiguo, con D0 CF 11 E0. Lo demás se
// lee como texto (CSV).
async function tipoPorContenido(ruta: string): Promise<'xlsx' | 'xls' | 'texto'> {
  const archivo = await open(ruta, 'r')
  try {
    const inicio = Buffer.alloc(4)
    await archivo.read(inicio, 0, 4, 0)
    if (inicio[0] === 0x50 && inicio[1] === 0x4b) return 'xlsx'
    if (inicio.equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]))) return 'xls'
    return 'texto'
  } finally {
    await archivo.close()
  }
}

interface Hoja {
  titulos: BusquedaTitulos
  datos: string[][]
  primeraFilaDatos: number
}

async function leerCsvEscalafon(ruta: string): Promise<Hoja> {
  const filas = leerCsv(decodificarCsv(await readFile(ruta)))
  const titulos = buscarTitulos(filas, 1)
  if (!titulos.encontrada) return { titulos, datos: [], primeraFilaDatos: 0 }
  // titulos.fila empieza en 1: los datos empiezan en la fila siguiente
  return { titulos, datos: filas.slice(titulos.fila), primeraFilaDatos: titulos.fila + 1 }
}

// Lee el Excel por partes (8.113 filas en medio segundo; leerlo entero tardaba minutos). Usa la
// primera hoja que tenga los títulos: si el Excel trae una portada u otra hoja antes, la salta.
async function leerXlsxEscalafon(ruta: string): Promise<Hoja> {
  const lector = new ExcelJS.stream.xlsx.WorkbookReader(ruta, {
    sharedStrings: 'cache',
    styles: 'ignore',
    hyperlinks: 'ignore',
    worksheets: 'emit'
  })
  // ExcelJS se cae ("reading 'sheets'") si en el archivo las hojas van antes que xl/workbook.xml,
  // como en los .xlsx que guardan LibreOffice, Google Sheets u otros programas. Con el índice
  // vacío desde el principio lee igual: solo no sabe el nombre de cada hoja, que aquí no se usa.
  const conModelo = lector as unknown as { model?: { sheets?: unknown[] } }
  conModelo.model ??= { sheets: [] }
  // Si ninguna hoja tiene los títulos, se informa lo que más se pareció
  let mejorFallida: BusquedaTitulos | null = null

  for await (const hoja of lector) {
    const arriba: string[][] = []
    let columnas: Columnas | null = null
    let filaTitulos = 0
    const datos: string[][] = []

    for await (const fila of hoja) {
      // values empieza en la columna 1 y puede tener huecos: Array.from los vuelve celdas vacías
      const valores = Array.from(fila.values as ExcelJS.CellValue[], textoCelda).slice(1)
      if (columnas) {
        // Si faltan filas en medio, se rellenan vacías para que los números de fila coincidan
        while (filaTitulos + 1 + datos.length < fila.number) datos.push([])
        datos.push(valores)
      } else if (fila.number <= FILAS_PARA_BUSCAR_TITULOS) {
        while (arriba.length < fila.number - 1) arriba.push([])
        arriba.push(valores)
        const titulos = buscarTitulos([valores], fila.number)
        if (titulos.encontrada) {
          columnas = titulos.columnas
          filaTitulos = titulos.fila
        }
      }
      // Las filas de abajo de una hoja sin títulos se dejan pasar: hay que leerlas para seguir
    }

    if (columnas) {
      return {
        titulos: { encontrada: true, columnas, fila: filaTitulos },
        datos,
        primeraFilaDatos: filaTitulos + 1
      }
    }
    const fallida = buscarTitulos(arriba, 1)
    if (!fallida.encontrada && fallida.fila !== null) {
      if (!mejorFallida || mejorFallida.encontrada || mejorFallida.fila === null) {
        mejorFallida = fallida
      }
    }
  }
  return {
    titulos: mejorFallida ?? { encontrada: false, fila: null, faltan: [] },
    datos: [],
    primeraFilaDatos: 0
  }
}

// Mensajes con palabras simples para los errores técnicos más comunes
function mensajeClaro(err: unknown): string {
  const e = err as NodeJS.ErrnoException
  const texto = e?.message ?? String(err)
  if (e?.code === 'EBUSY' || e?.code === 'EPERM' || e?.code === 'EACCES') {
    return 'El archivo está abierto en otro programa (por ejemplo, Excel) o no se puede leer. Ciérrelo y vuelva a intentar.'
  }
  if (e?.code === 'ENOENT') return 'No se encontró el archivo. Puede que se haya movido o borrado.'
  // Empieza como un .xlsx pero ExcelJS no lo pudo abrir
  if (/zip|central directory|end of data|invalid signature|corrupt|unsupported/i.test(texto)) {
    return (
      'El archivo no es un Excel .xlsx válido: puede estar dañado o protegido con clave. Ábralo ' +
      'en Excel y use "Guardar como" ".xlsx" o "CSV".'
    )
  }
  return texto
}
