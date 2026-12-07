import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import ExcelJS from 'exceljs'
import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { generarPlantilla, leerPlantilla } from './plantillaEquiposExcel'
import { COLUMNAS_PARQUE, COLUMNAS_PLANTILLA, revisarPlantilla } from '../shared/plantillaEquipos'
import { revisarInventario, sugerirMapeo } from '../shared/inventario'
import { leerArchivoInventario } from './inventarioExcel'

// La plantilla de equipos de ida y vuelta: la app la genera, alguien la llena y la app la lee
let carpeta: string
const ruta = (nombre: string): string => join(carpeta, nombre)

beforeAll(async () => {
  carpeta = await mkdtemp(join(tmpdir(), 'plantilla-'))
})
afterAll(async () => {
  await rm(carpeta, { recursive: true, force: true })
})

const listas = {
  repartos: ['COMACO', 'ALA 11'],
  directorias: [{ nombre: 'DIRTIC', secciones: ['REDES', 'SOPORTE'] }],
  ubicaciones: ['BODEGA TICS']
}

describe('plantilla de equipos en Excel', () => {
  it('genera la plantilla con sus 3 hojas y las listas desplegables', async () => {
    await generarPlantilla(ruta('vacia.xlsx'), listas)
    const libro = new ExcelJS.Workbook()
    await libro.xlsx.readFile(ruta('vacia.xlsx'))
    expect(libro.worksheets.map((h) => h.name)).toEqual(['Equipos', 'Instrucciones', 'Listas'])
    const equipos = libro.getWorksheet('Equipos')!
    expect(equipos.getCell('A1').value).toBe('CÓDIGO DEL BIEN')
    // Reparto (columna R) con la lista de la hoja Listas
    expect(equipos.getCell('R2').dataValidation).toMatchObject({
      type: 'list',
      formulae: ['Listas!$C$2:$C$3']
    })
    expect(libro.getWorksheet('Listas')!.getCell('J3').value).toBe('SOPORTE')
  })

  it('lee la plantilla llenada y sus filas pasan la revisión', async () => {
    // El archivo llenado se arma aqui con los titulos de la plantilla. (Abrir la plantilla con
    // ExcelJS y volver a guardarla agrega entradas de carpeta al ZIP con las que el lector por
    // partes no encuentra los textos; un archivo guardado por Excel se leyo bien, probado el
    // 2026-11-16 en la PC de la oficina.)
    const libro = new ExcelJS.Workbook()
    const hoja = libro.addWorksheet('Equipos')
    hoja.addRow(COLUMNAS_PLANTILLA.map((c) => c.titulo))
    // Codigo, serie, ..., reparto (18), directoria, seccion, cedula, custodio, lugar (23)
    hoja.getRow(2).values = ['FAE-1', '', 'PC-01', 'LAPTOP']
    hoja.getCell(2, 18).value = 'ALA 11'
    hoja.getCell(2, 23).value = 'BODEGA TICS'
    // Con el contenido completo de una vez: con xlsx.writeFile, en Windows a veces se leia el
    // archivo antes de que terminara de escribirse y la prueba fallaba de vez en cuando
    await writeFile(ruta('llena.xlsx'), Buffer.from(await libro.xlsx.writeBuffer()))

    const tabla = await leerPlantilla(ruta('llena.xlsx'))
    expect(tabla.primeraFilaDatos).toBe(2)
    const { validas, errores } = revisarPlantilla(tabla.datos, tabla.primeraFilaDatos, {
      repartos: [
        { id: 1, nombre: 'COMACO' },
        { id: 2, nombre: 'ALA 11' }
      ],
      directorias: [],
      ubicaciones: [{ id: 7, nombre: 'BODEGA TICS' }],
      cedulas: new Set(),
      codigos: new Set(),
      series: new Set()
    })
    expect(errores).toEqual([])
    expect(validas).toHaveLength(1)
    expect(validas[0]).toMatchObject({
      fila: 2,
      custodio: { ubicacionId: 7 },
      ficha: { codigo: 'FAE-1', nombre: 'PC-01', tipo: 'LAPTOP', repartoId: 2 }
    })
  })

  // 2026-11-18: el lector por partes de ExcelJS, con las hojas guardadas antes de la lista de textos
  // (como guardan Excel y ExcelJS), a veces devolvia los textos vacios y "no encontraba" los titulos.
  // tablaExcel.ts reordena el archivo antes de leerlo; leido muchas veces seguidas, no debe fallar.
  it('lee bien el mismo archivo 25 veces seguidas', async () => {
    const libro = new ExcelJS.Workbook()
    libro.addWorksheet('Equipos').addRow(COLUMNAS_PLANTILLA.map((c) => c.titulo))
    await writeFile(ruta('repetida.xlsx'), Buffer.from(await libro.xlsx.writeBuffer()))
    for (let i = 0; i < 25; i++) {
      expect((await leerPlantilla(ruta('repetida.xlsx'))).primeraFilaDatos).toBe(2)
    }
  })

  it('la del parque: sin reparto ni lugar, y la carga reconoce todas sus columnas', async () => {
    await generarPlantilla(ruta('parque.xlsx'), listas, true)
    const libro = new ExcelJS.Workbook()
    await libro.xlsx.readFile(ruta('parque.xlsx'))
    const titulos = (libro.getWorksheet('Equipos')!.getRow(1).values as string[]).slice(1)
    expect(titulos).toEqual(COLUMNAS_PARQUE.map((c) => c.titulo))
    expect(titulos).not.toContain('REPARTO')
    expect(titulos).toHaveLength(COLUMNAS_PLANTILLA.length - 2)
    expect(titulos.slice(0, 2)).toEqual(['TAG (CÉDULA)', 'RESPONSABLE'])
    const mapeo = sugerirMapeo(titulos)
    expect(Object.values(mapeo).sort((a, b) => a - b)).toEqual(titulos.map((_, i) => i))
    // Vacia no se carga
    await expect(leerArchivoInventario(ruta('parque.xlsx'))).rejects.toThrow(/ninguna fila/)

    const llena = new ExcelJS.Workbook()
    const hoja = llena.addWorksheet('Equipos')
    hoja.addRow(titulos)
    const datos: Record<string, string> = {
      'TAG (CÉDULA)': '0102030400',
      SERIE: '5CG1',
      'NOMBRE DEL EQUIPO': 'PC-01',
      TIPO: 'LAPTOP',
      CONEXIÓN: 'WIFI',
      'USUARIO DE WINDOWS': 'jperez',
      DIRECTORÍA: 'DIRTIC',
      SECCIÓN: 'REDES',
      RESPONSABLE: 'SUBS PEREZ JUAN'
    }
    hoja.addRow(titulos.map((t) => datos[t] ?? ''))
    await writeFile(ruta('parque-llena.xlsx'), Buffer.from(await llena.xlsx.writeBuffer()))
    const l = await leerArchivoInventario(ruta('parque-llena.xlsx'))
    const r = revisarInventario(l.datos, sugerirMapeo(l.titulos), l.titulos, l.primeraFilaDatos)
    expect(r.errores).toEqual([])
    expect(r.validas).toHaveLength(1)
    expect(r.validas[0]).toMatchObject({
      tag: '0102030400',
      cedula: '0102030400',
      serial: '5CG1',
      nombre: 'PC-01',
      tipo: 'LAPTOP',
      conexion: 'WIFI',
      usuario: 'jperez',
      ubicacion: 'DIRTIC',
      area: 'REDES',
      responsable: 'SUBS PEREZ JUAN',
      otros: null
    })
  })

  it('no acepta un Excel que no es la plantilla', async () => {
    const libro = new ExcelJS.Workbook()
    libro.addWorksheet('Inventario').addRow(['ID EQUIPO', 'SERIE', 'RESPONSABLE'])
    await writeFile(ruta('otro.xlsx'), Buffer.from(await libro.xlsx.writeBuffer()))
    await expect(leerPlantilla(ruta('otro.xlsx'))).rejects.toThrow(/no es la plantilla/)
  })
})
