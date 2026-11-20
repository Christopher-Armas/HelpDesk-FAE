import ExcelJS from 'exceljs'
import { leerTabla, FILAS_PARA_BUSCAR_TITULOS, type Tabla } from './tablaExcel'
import {
  COLUMNAS_PLANTILLA,
  PROPIEDADES,
  CONEXIONES,
  DIRECTORIO_ACTIVO,
  TIPOS_EQUIPO,
  esTituloDePlantilla
} from '../shared/plantillaEquipos'

// La plantilla de equipos en Excel (panel de equipos, paso 3, 2026-11-16): la genera la app con
// sus columnas fijas, listas desplegables e instrucciones, y al cargarla solo acepta esa misma
// plantilla.

// Filas con listas desplegables (mas de las que tiene un reparto)
const FILAS_CON_LISTAS = 1000
const AZUL = 'FF1F3A5F'

export interface ListasPlantilla {
  repartos: string[]
  directorias: { nombre: string; secciones: string[] }[]
  ubicaciones: string[]
}

const letra = (n: number): string => String.fromCharCode(64 + n)

export async function generarPlantilla(ruta: string, listas: ListasPlantilla): Promise<void> {
  const libro = new ExcelJS.Workbook()
  libro.creator = 'HelpDesk TI'

  // Hoja 1: los equipos
  const hoja = libro.addWorksheet('Equipos', {
    views: [{ state: 'frozen', ySplit: 1 }]
  })
  hoja.columns = COLUMNAS_PLANTILLA.map((c) => ({ header: c.titulo, key: c.clave, width: c.ancho }))
  const titulos = hoja.getRow(1)
  titulos.height = 30
  titulos.eachCell((celda, n) => {
    const columna = COLUMNAS_PLANTILLA[n - 1]
    celda.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    celda.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    // Obligatorios en otro color: reparto y el custodio (una de las 3 columnas)
    const destacada = ['reparto', 'cedula', 'custodio', 'lugar'].includes(columna.clave)
    celda.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: destacada ? 'FF0958D9' : AZUL }
    }
    if (columna.ayuda) celda.note = columna.ayuda
  })
  // Como texto, para que Excel no le quite el cero a la cedula ni cambie los codigos
  for (const clave of ['codigo', 'serial', 'cedula', 'ip', 'mac'] as const) {
    hoja.getColumn(clave).numFmt = '@'
  }

  // Hoja 2: instrucciones (se llena mas abajo); hoja 3: las listas
  const ayuda = libro.addWorksheet('Instrucciones')
  const hojaListas = libro.addWorksheet('Listas')
  const columnasListas: [string, string[]][] = [
    ['TIPO', TIPOS_EQUIPO],
    ['PROPIEDAD', PROPIEDADES],
    ['REPARTO', listas.repartos],
    ['DIRECTORÍA', listas.directorias.map((d) => d.nombre)],
    ['LUGAR', listas.ubicaciones],
    ['CONEXIÓN', CONEXIONES],
    ['DIRECTORIO ACTIVO', DIRECTORIO_ACTIVO]
  ]
  columnasListas.forEach(([titulo, valores], i) => {
    const col = hojaListas.getColumn(i + 1)
    col.width = 22
    hojaListas.getCell(1, i + 1).value = titulo
    hojaListas.getCell(1, i + 1).font = { bold: true }
    valores.forEach((v, j) => (hojaListas.getCell(j + 2, i + 1).value = v))
  })
  // Directoria y seccion juntas, para buscar la seccion de cada directoria
  hojaListas.getCell(1, 9).value = 'DIRECTORÍA'
  hojaListas.getCell(1, 10).value = 'SECCIÓN'
  hojaListas.getCell(1, 9).font = { bold: true }
  hojaListas.getCell(1, 10).font = { bold: true }
  hojaListas.getColumn(9).width = 16
  hojaListas.getColumn(10).width = 22
  let filaSeccion = 2
  for (const d of listas.directorias) {
    for (const s of d.secciones) {
      hojaListas.getCell(filaSeccion, 9).value = d.nombre
      hojaListas.getCell(filaSeccion, 10).value = s
      filaSeccion++
    }
  }

  // Listas desplegables en la hoja de equipos
  const rango = (i: number, cuantos: number): string =>
    `Listas!$${letra(i + 1)}$2:$${letra(i + 1)}$${Math.max(cuantos + 1, 2)}`
  const desplegables: [string, string, string][] = [
    ['tipo', rango(0, TIPOS_EQUIPO.length), 'Elija un tipo de la lista.'],
    ['propiedad', rango(1, PROPIEDADES.length), 'Elija INSTITUCIONAL o PERSONAL.'],
    ['reparto', rango(2, listas.repartos.length), 'Elija un reparto de la lista.'],
    ['directoria', rango(3, listas.directorias.length), 'Elija una directoría de la lista.'],
    ['lugar', rango(4, listas.ubicaciones.length), 'Elija un lugar de la lista.'],
    ['conexion', rango(5, CONEXIONES.length), 'Elija CABLE, WIFI o SIN RED.'],
    ['directorioActivo', rango(6, DIRECTORIO_ACTIVO.length), 'Elija AGREGADO o PENDIENTE.']
  ]
  for (const [clave, formula, error] of desplegables) {
    const n = COLUMNAS_PLANTILLA.findIndex((c) => c.clave === clave) + 1
    for (let f = 2; f <= FILAS_CON_LISTAS + 1; f++) {
      hoja.getCell(f, n).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [formula],
        showErrorMessage: true,
        errorTitle: 'Valor no válido',
        error
      }
    }
  }

  // Las instrucciones
  ayuda.getColumn(1).width = 110
  const lineas = [
    'PLANTILLA DE EQUIPOS DEL HELPDESK TI',
    '',
    'Cómo llenarla:',
    '1. Un equipo por fila, en la hoja "Equipos". No cambie ni mueva los títulos de la fila 1.',
    '2. El CÓDIGO TIC lo pone el sistema al cargar. El CÓDIGO DEL BIEN y la SERIE se escriben solo si se tienen (no escriba S/N: deje la celda vacía).',
    '3. El REPARTO es obligatorio. TIPO, PROPIEDAD, CONEXIÓN, DIRECTORIO ACTIVO, REPARTO, DIRECTORÍA y LUGAR se eligen de la lista.',
    '4. La SECCIÓN debe ser de la directoría elegida (vea la hoja "Listas", columnas DIRECTORÍA y SECCIÓN).',
    '5. El custodio va en UNA SOLA de las 3 últimas columnas:',
    '   - CÉDULA DEL CUSTODIO: si la persona está en el escalafón.',
    '   - CUSTODIO SIN CÉDULA: grado y nombres, si la persona no está en el escalafón.',
    '   - LUGAR: si el equipo está a cargo de un lugar, por ejemplo BODEGA TICS.',
    '6. Si una fila tiene un error, el HelpDesk no carga nada y dice qué corregir en cada fila.',
    '',
    'Ejemplo de una fila:',
    'FAE-0001 | 5CG1234XYZ | PC-FINANZAS-01 | ESCRITORIO | INSTITUCIONAL | HP | PRODESK 400 | Core i5 | 8 GB | SSD 480 GB | Windows 11 | 10.160.10.25 | 10:7C:61:4E:FA:8C | CABLE | AGREGADO | jperez | jperez@dominio.gob.ec | (reparto) | (directoría) | (sección) | 1712345678 | (vacío) | (vacío)'
  ]
  lineas.forEach((t, i) => {
    const celda = ayuda.getCell(i + 1, 1)
    celda.value = t
    celda.alignment = { wrapText: true }
    if (i === 0) celda.font = { bold: true, size: 14, color: { argb: AZUL } }
  })

  await libro.xlsx.writeFile(ruta)
}

// Lee la plantilla llenada. Solo acepta la del HelpDesk: la fila de titulos debe ser la misma.
export function leerPlantilla(ruta: string): Promise<Tabla<true>> {
  return leerTabla<true>(ruta, {
    queEs: 'la plantilla de equipos',
    buscarTitulos: (filas, primerNumero) => {
      const i = filas.slice(0, FILAS_PARA_BUSCAR_TITULOS).findIndex(esTituloDePlantilla)
      return i >= 0
        ? { encontrada: true, columnas: true, fila: primerNumero + i }
        : { encontrada: false, fila: null, faltan: [] }
    },
    mensajeSinTitulos: () =>
      'Este archivo no es la plantilla de equipos del HelpDesk (o se cambiaron sus títulos). Descargue la plantilla, copie los datos en ella y vuelva a cargarla.'
  })
}
