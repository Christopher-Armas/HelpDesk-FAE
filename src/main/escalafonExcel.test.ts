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

  it('explica qué hacer con un .xls, un .xlsx dañado o un archivo vacío', async () => {
    await writeFile(ruta('viejo.xls'), 'x')
    await expect(leerArchivoEscalafon(ruta('viejo.xls'))).rejects.toThrow(/Guardar como/)
    await writeFile(ruta('danado.xlsx'), 'esto no es un excel')
    await expect(leerArchivoEscalafon(ruta('danado.xlsx'))).rejects.toThrow(/no es un Excel/)
    await writeFile(ruta('vacio.csv'), '')
    await expect(leerArchivoEscalafon(ruta('vacio.csv'))).rejects.toThrow(/vacío/)
    await expect(leerArchivoEscalafon(ruta('foto.png'))).rejects.toThrow(/\.xlsx.*\.csv/)
  })
})
