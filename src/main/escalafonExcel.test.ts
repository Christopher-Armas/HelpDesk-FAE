import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { leerArchivoEscalafon } from './escalafonExcel'

// Archivos de prueba en una carpeta temporal, con cédulas y nombres inventados
let carpeta: string
const ruta = (nombre: string): string => join(carpeta, nombre)

beforeAll(async () => {
  carpeta = await mkdtemp(join(tmpdir(), 'escalafon-'))
})
afterAll(async () => {
  await rm(carpeta, { recursive: true, force: true })
})

describe('leerArchivoEscalafon', () => {
  it('lee un Excel con una portada antes y los títulos en la fila 3', async () => {
    const libro = new ExcelJS.Workbook()
    libro.addWorksheet('Portada').addRow(['ESCALAFÓN DEL PERSONAL'])
    const hoja = libro.addWorksheet('Personal')
    hoja.addRow(['FUERZA AÉREA ECUATORIANA'])
    hoja.addRow([])
    hoja.addRow(['N° CÉDULA', 'APELLIDOS Y NOMBRES', 'SEXO', 'GRADO', 'REPARTO', 'TELÉFONO'])
    // La cédula como número, sin el 0 de adelante, como la deja Excel
    hoja.addRow([912345675, 'PEÑA  LOPEZ JOSE', 'm', 'SLDO', 'COMG', 991234567])
    hoja.addRow([1712345670, 'CEDULA MALA', 'F', 'CBOS', 'COMG', ''])
    await libro.xlsx.writeFile(ruta('escalafon.xlsx'))

    const r = await leerArchivoEscalafon(ruta('escalafon.xlsx'))
    expect(r.filas).toEqual([
      {
        cedula: '0912345675',
        nombres: 'PEÑA LOPEZ JOSE',
        sexo: 'M',
        telefono: '0991234567',
        grado: 'SLDO',
        reparto: 'COMG'
      }
    ])
    expect(r.errores.map((e) => e.fila)).toEqual([5])
  })

  it('lee un CSV de Excel en español: ANSI, punto y coma y APELLIDOS y NOMBRES separados', async () => {
    const texto =
      'CEDULA;APELLIDOS;NOMBRES;SEXO;GRADO;REPARTO;TELEF.\r\n' +
      '1712345675.0;"PEÑA, LOPEZ";JOSÉ;Masculino;SLDO;COMG;O99 123 4567\r\n'
    await writeFile(ruta('escalafon.csv'), Buffer.from(texto, 'latin1'))

    const r = await leerArchivoEscalafon(ruta('escalafon.csv'))
    expect(r.errores).toEqual([])
    expect(r.filas[0]).toMatchObject({
      cedula: '1712345675',
      nombres: 'PEÑA, LOPEZ JOSÉ',
      sexo: 'M',
      telefono: '0991234567'
    })
  })

  it('dice qué columnas faltan si no encuentra los títulos', async () => {
    await writeFile(ruta('incompleto.csv'), 'CEDULA,NOMBRES,SEXO\n1712345675,JUAN,M\n')
    await expect(leerArchivoEscalafon(ruta('incompleto.csv'))).rejects.toThrow(
      /fila 1 .* le falta: GRADO, REPARTO/
    )
  })

  it('reconoce el tipo por el contenido: un CSV con nombre .xlsx se lee como CSV', async () => {
    await writeFile(
      ruta('en_realidad_csv.xlsx'),
      '"CEDULA","NOMBRES","SEXO","GRADO","REPARTO"\n"1712345675","PEREZ JUAN","M","SLDO","COMG"\n'
    )
    const r = await leerArchivoEscalafon(ruta('en_realidad_csv.xlsx'))
    expect(r.filas.map((f) => f.cedula)).toEqual(['1712345675'])
  })

  it('explica qué hacer con un .xls, un .xlsx dañado o un archivo vacío', async () => {
    // Un .xls antiguo empieza con D0 CF 11 E0, aunque le hayan cambiado el nombre a .xlsx
    const xls = Buffer.concat([Buffer.from([0xd0, 0xcf, 0x11, 0xe0]), Buffer.alloc(100)])
    await writeFile(ruta('viejo.xls'), xls)
    await expect(leerArchivoEscalafon(ruta('viejo.xls'))).rejects.toThrow(/Guardar como/)
    await writeFile(ruta('viejo_renombrado.xlsx'), xls)
    await expect(leerArchivoEscalafon(ruta('viejo_renombrado.xlsx'))).rejects.toThrow(
      /Excel antiguo/
    )
    // Empieza como un .xlsx (PK) pero está dañado
    await writeFile(ruta('danado.xlsx'), Buffer.concat([Buffer.from('PK'), Buffer.alloc(200, 7)]))
    await expect(leerArchivoEscalafon(ruta('danado.xlsx'))).rejects.toThrow(/no es un Excel/)
    await writeFile(ruta('vacio.csv'), '')
    await expect(leerArchivoEscalafon(ruta('vacio.csv'))).rejects.toThrow(/vacío/)
    await expect(leerArchivoEscalafon(ruta('foto.png'))).rejects.toThrow(/\.xlsx.*\.csv/)
  })
})
