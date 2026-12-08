import ExcelJS from 'exceljs'
import { open, readFile, stat } from 'fs/promises'
import { basename, extname } from 'path'
import { Readable } from 'stream'
import JSZip from 'jszip'
import { decodificarCsv, leerCsv } from '../shared/csv'
import { anotarError, esInesperado } from './registroErrores'

// Lector de una tabla en Excel (.xlsx) o CSV, a prueba de errores (2026-11-05). Lo usan
// "Actualizar escalafon" y "Cargar inventario". Cada uno dice como reconoce su fila de titulos.
// - El tipo se reconoce por el contenido y no por el nombre: un CSV con nombre
//   .xlsx se lee como CSV; un .xls antiguo explica como guardarlo.
// - En un Excel se usa la primera hoja que tenga los titulos (se saltan portadas u otras hojas).
// - Los errores salen con palabras para el administrador, no tecnicas.

// Mas grande que esto ya no es una de nuestras tablas (el escalafon tiene unas 8.000 filas)
const TAMANO_MAXIMO = 30 * 1024 * 1024
const FILAS_MAXIMAS = 100000

export const EXTENSIONES_TABLA = ['xlsx', 'csv']

// Cuantas filas de arriba se revisan buscando los titulos
export const FILAS_PARA_BUSCAR_TITULOS = 30

export type BusquedaTitulos<C> =
  | { encontrada: true; columnas: C; fila: number }
  // fila y faltan: la fila que mas se parecio a los titulos, para decir que le falta
  | { encontrada: false; fila: number | null; faltan: string[] }

export interface OpcionesTabla<C> {
  // Busca la fila de titulos entre las filas dadas. primerNumero: el numero de fila (como lo ve el
  // usuario) de filas[0].
  buscarTitulos: (filas: string[][], primerNumero: number) => BusquedaTitulos<C>
  // Mensaje cuando ninguna hoja tiene los titulos
  mensajeSinTitulos: (b: { fila: number | null; faltan: string[] }) => string
  // "el escalafon", "el inventario": para los mensajes
  queEs: string
}

export interface Tabla<C> {
  archivo: string
  columnas: C
  // Las filas de debajo de los titulos, y el numero de fila (como lo ve el usuario) de la primera
  datos: string[][]
  primeraFilaDatos: number
}

// El valor de una celda como texto, sea numero, texto con formato, formula o fecha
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

export async function leerTabla<C>(ruta: string, opciones: OpcionesTabla<C>): Promise<Tabla<C>> {
  const extension = extname(ruta).slice(1).toLowerCase()
  if (![...EXTENSIONES_TABLA, 'xls'].includes(extension)) {
    throw new Error('El archivo debe ser un Excel (.xlsx) o un CSV (.csv).')
  }

  try {
    const { size } = await stat(ruta)
    if (size === 0) throw new Error('El archivo está vacío.')
    if (size > TAMANO_MAXIMO) {
      throw new Error(`El archivo es demasiado grande para ser ${opciones.queEs} (más de 30 MB).`)
    }
    const tipo = await tipoPorContenido(ruta)
    if (tipo === 'xls') {
      throw new Error(
        'Es un Excel antiguo (.xls). Ábralo en Excel y use "Guardar como" "Libro de Excel (.xlsx)" o "CSV".'
      )
    }
    const hoja = tipo === 'xlsx' ? await leerXlsx(ruta, opciones) : await leerTexto(ruta, opciones)
    if (!hoja.titulos.encontrada) throw new Error(opciones.mensajeSinTitulos(hoja.titulos))
    if (hoja.datos.length > FILAS_MAXIMAS) {
      throw new Error(
        `El archivo tiene más de ${FILAS_MAXIMAS} filas: no parece ${opciones.queEs}.`
      )
    }
    return {
      archivo: basename(ruta),
      columnas: hoja.titulos.columnas,
      datos: hoja.datos,
      primeraFilaDatos: hoja.primeraFilaDatos
    }
  } catch (err) {
    // Lo inesperado queda en el registro de errores antes de volverse un mensaje claro
    if (esInesperado(err)) anotarError('lectura de Excel', err)
    throw new Error(mensajeClaro(err))
  }
}

// Un .xlsx es un ZIP por dentro y empieza con "PK"; un .xls antiguo, con D0 CF 11 E0. Lo demas se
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

interface Hoja<C> {
  titulos: BusquedaTitulos<C>
  datos: string[][]
  primeraFilaDatos: number
}

async function leerTexto<C>(ruta: string, opciones: OpcionesTabla<C>): Promise<Hoja<C>> {
  const filas = leerCsv(decodificarCsv(await readFile(ruta)))
  const titulos = opciones.buscarTitulos(filas.slice(0, FILAS_PARA_BUSCAR_TITULOS), 1)
  if (!titulos.encontrada) return { titulos, datos: [], primeraFilaDatos: 0 }
  // titulos.fila empieza en 1: los datos empiezan en la fila siguiente
  return { titulos, datos: filas.slice(titulos.fila), primeraFilaDatos: titulos.fila + 1 }
}

// El .xlsx con sus partes reordenadas: primero el indice, las relaciones, el libro y la lista de
// textos (sharedStrings); despues las hojas. Excel y ExcelJS guardan las hojas ANTES de la lista de
// textos y el lector por partes de ExcelJS, al leerlas asi, a veces devolvia todos los textos vacios
// (en una prueba, 45 de 50 lecturas del mismo archivo; los titulos "no se encontraban", tambien en
// Actualizar escalafon). Con la lista de textos primero no tiene que esperar nada (2026-11-18). Se
// arma sin comprimir (STORE): es rapido y solo vive en memoria mientras se lee.
async function conTextosPrimero(ruta: string): Promise<Readable> {
  const original = await JSZip.loadAsync(await readFile(ruta))
  const orden = (n: string): number =>
    n === '[Content_Types].xml'
      ? 0
      : n.startsWith('_rels/')
        ? 1
        : n === 'xl/workbook.xml'
          ? 2
          : n.startsWith('xl/_rels/')
            ? 3
            : n === 'xl/sharedStrings.xml'
              ? 4
              : n.startsWith('xl/worksheets/')
                ? 6
                : 5
  const nombres = Object.keys(original.files)
    .filter((n) => !original.files[n].dir)
    .sort((a, b) => orden(a) - orden(b))
  const nuevo = new JSZip()
  for (const n of nombres) nuevo.file(n, await original.files[n].async('nodebuffer'))
  return Readable.from(await nuevo.generateAsync({ type: 'nodebuffer', compression: 'STORE' }))
}

// Lee el Excel por partes (8.113 filas en medio segundo; leerlo entero tardaba minutos). Usa la
// primera hoja que tenga los titulos.
async function leerXlsx<C>(ruta: string, opciones: OpcionesTabla<C>): Promise<Hoja<C>> {
  const lector = new ExcelJS.stream.xlsx.WorkbookReader(await conTextosPrimero(ruta), {
    sharedStrings: 'cache',
    styles: 'ignore',
    hyperlinks: 'ignore',
    worksheets: 'emit'
  })
  // ExcelJS se cae ("reading 'sheets'") si en el archivo las hojas van antes que xl/workbook.xml,
  // como en los .xlsx que guardan LibreOffice, Google Sheets u otros programas. Con el indice
  // vacio desde el principio lee igual: solo no sabe el nombre de cada hoja, que aqui no se usa.
  const conModelo = lector as unknown as { model?: { sheets?: unknown[] } }
  conModelo.model ??= { sheets: [] }
  // Si ninguna hoja tiene los titulos, se informa lo que mas se parecio
  let mejorFallida: BusquedaTitulos<C> | null = null

  for await (const hoja of lector) {
    const arriba: string[][] = []
    let columnas: C | null = null
    let filaTitulos = 0
    const datos: string[][] = []

    for await (const fila of hoja) {
      // values empieza en la columna 1 y puede tener huecos: Array.from los vuelve celdas vacias
      const valores = Array.from(fila.values as ExcelJS.CellValue[], textoCelda).slice(1)
      if (columnas) {
        // Si faltan filas en medio, se rellenan vacias para que los numeros de fila coincidan
        while (filaTitulos + 1 + datos.length < fila.number) datos.push([])
        datos.push(valores)
      } else if (fila.number <= FILAS_PARA_BUSCAR_TITULOS) {
        while (arriba.length < fila.number - 1) arriba.push([])
        arriba.push(valores)
        const titulos = opciones.buscarTitulos([valores], fila.number)
        if (titulos.encontrada) {
          columnas = titulos.columnas
          filaTitulos = titulos.fila
        }
      }
      // Las filas de abajo de una hoja sin titulos se dejan pasar: hay que leerlas para seguir
    }

    if (columnas) {
      return {
        titulos: { encontrada: true, columnas, fila: filaTitulos },
        datos,
        primeraFilaDatos: filaTitulos + 1
      }
    }
    const fallida = opciones.buscarTitulos(arriba, 1)
    if (!fallida.encontrada && fallida.fila !== null && !mejorFallida) mejorFallida = fallida
  }
  return {
    titulos: mejorFallida ?? { encontrada: false, fila: null, faltan: [] },
    datos: [],
    primeraFilaDatos: 0
  }
}

// Todas las hojas del archivo, cada una con sus filas como texto (2026-11-10, inventario desde
// cualquier Excel): quien la usa decide cual es la fila de titulos. Un CSV es una sola hoja.
export async function leerHojas(ruta: string): Promise<{ archivo: string; hojas: string[][][] }> {
  const extension = extname(ruta).slice(1).toLowerCase()
  if (![...EXTENSIONES_TABLA, 'xls'].includes(extension)) {
    throw new Error('El archivo debe ser un Excel (.xlsx) o un CSV (.csv).')
  }
  try {
    const { size } = await stat(ruta)
    if (size === 0) throw new Error('El archivo está vacío.')
    if (size > TAMANO_MAXIMO) throw new Error('El archivo es demasiado grande (más de 30 MB).')
    const tipo = await tipoPorContenido(ruta)
    if (tipo === 'xls') {
      throw new Error(
        'Es un Excel antiguo (.xls). Ábralo en Excel y use "Guardar como" "Libro de Excel (.xlsx)" o "CSV".'
      )
    }
    const hojas =
      tipo === 'xlsx' ? await todasLasHojas(ruta) : [leerCsv(decodificarCsv(await readFile(ruta)))]
    const filas = hojas.reduce((n, h) => n + h.length, 0)
    if (filas > FILAS_MAXIMAS) throw new Error(`El archivo tiene más de ${FILAS_MAXIMAS} filas.`)
    return { archivo: basename(ruta), hojas }
  } catch (err) {
    // Lo inesperado queda en el registro de errores antes de volverse un mensaje claro
    if (esInesperado(err)) anotarError('lectura de Excel', err)
    throw new Error(mensajeClaro(err))
  }
}

async function todasLasHojas(ruta: string): Promise<string[][][]> {
  const lector = new ExcelJS.stream.xlsx.WorkbookReader(await conTextosPrimero(ruta), {
    sharedStrings: 'cache',
    styles: 'ignore',
    hyperlinks: 'ignore',
    worksheets: 'emit'
  })
  // Igual que en leerXlsx: sin esto ExcelJS se cae con los .xlsx de LibreOffice o Google Sheets
  const conModelo = lector as unknown as { model?: { sheets?: unknown[] } }
  conModelo.model ??= { sheets: [] }
  const hojas: string[][][] = []
  let total = 0
  for await (const hoja of lector) {
    const filas: string[][] = []
    for await (const fila of hoja) {
      // Las filas que faltan en medio quedan vacias, para que los numeros de fila coincidan
      while (filas.length < fila.number - 1) filas.push([])
      filas.push(Array.from(fila.values as ExcelJS.CellValue[], textoCelda).slice(1))
      if (++total > FILAS_MAXIMAS)
        throw new Error(`El archivo tiene más de ${FILAS_MAXIMAS} filas.`)
    }
    hojas.push(filas)
  }
  return hojas
}

// Mensajes con palabras simples para los errores tecnicos mas comunes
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
