import { describe, expect, it } from 'vitest'
import {
  buscarTitulosInventario,
  columnasInventario,
  cruzarResponsable,
  normalizarCodigo,
  palabrasNombre,
  revisarInventario
} from './inventario'

// Títulos de la hoja "4. Equipos Informáticos" de la plantilla de activos de información
const TITULOS = [
  'ORD',
  'ID EQUIPO',
  'SERIAL',
  'MARCA',
  'MODELO',
  'NOMBRE',
  'MAC',
  'IP',
  'SISTEMA OPERATIVO',
  'ALMACENAMIENTO',
  'PROCESADOR',
  'MEMORIA',
  'UBICACIÓN',
  'ÁREA ASIGNADA',
  'RESPONSABLE',
  'EMPRESA'
]

describe('columnasInventario', () => {
  it('reconoce los títulos de la plantilla de activos', () => {
    expect(columnasInventario(TITULOS)).toEqual({
      codigo: 1,
      serial: 2,
      marca: 3,
      modelo: 4,
      nombre: 5,
      mac: 6,
      ip: 7,
      sistema: 8,
      almacenamiento: 9,
      procesador: 10,
      memoria: 11,
      ubicacion: 12,
      area: 13,
      responsable: 14
    })
  })

  it('"DIRECCIÓN IP" es la IP y "DIRECCIÓN" sola es la ubicación', () => {
    expect(columnasInventario(['DIRECCIÓN IP', 'DIRECCIÓN'])).toEqual({ ip: 0, ubicacion: 1 })
  })

  it('no toma por inventario una tabla sin ID EQUIPO ni marca, modelo o serial', () => {
    expect(buscarTitulosInventario([['ORD', 'ID SERVICIO', 'NOMBRE', 'IP']])).toEqual({
      encontrada: false,
      fila: 1,
      faltan: ['ID EQUIPO', 'SERIAL, MARCA o MODELO']
    })
    const b = buscarTitulosInventario([['EQUIPOS'], [], TITULOS], 5)
    expect(b.encontrada && b.fila).toBe(7)
  })
})

describe('revisarInventario', () => {
  const columnas = columnasInventario(TITULOS)
  // Datos inventados
  const fila = (codigo: string, responsable = 'SUBS PEREZ JUAN'): string[] => [
    '1',
    codigo,
    'esw123',
    'hp',
    'ProDesk  400',
    responsable,
    '10-7c-61-4e-fa-8c',
    '10.0.0.1',
    'WINDOWS 11',
    '480 GB',
    'CORE I3',
    '8 GB',
    'dirace',
    'finanzas',
    responsable,
    'EMPRESA X'
  ]

  it('limpia cada equipo y avisa los que no tienen código o lo repiten', () => {
    const { validas, errores } = revisarInventario(
      [fila(' esw 123 '), ['', ''], fila(''), fila('ESW 123'), fila('34417185.0')],
      columnas,
      7
    )
    expect(validas.map((v) => v.codigo)).toEqual(['ESW 123', '34417185'])
    expect(validas[0]).toMatchObject({
      serial: 'ESW123',
      marca: 'HP',
      modelo: 'ProDesk 400',
      mac: '10-7C-61-4E-FA-8C',
      ubicacion: 'DIRACE',
      area: 'FINANZAS',
      responsable: 'SUBS PEREZ JUAN'
    })
    expect(errores.map((e) => [e.fila, e.motivo])).toEqual([
      [9, 'Sin ID EQUIPO.'],
      [10, 'ID EQUIPO repetido (ya está en la fila 7).']
    ])
  })

  it('"S/N", "EQ. NUEVO" o una capacidad no son un código', () => {
    const { validas, errores } = revisarInventario(
      [fila('S/N'), fila('s/n'), fila('EQ. NUEVO'), fila('16,00 GB')],
      columnas,
      7
    )
    expect(validas).toEqual([])
    expect(errores.map((e) => e.motivo)).toEqual([
      'Sin ID EQUIPO (dice "S/N"): póngale el código del bien en el archivo.',
      'Sin ID EQUIPO (dice "S/N"): póngale el código del bien en el archivo.',
      'Sin ID EQUIPO (dice "EQ. NUEVO"): póngale el código del bien en el archivo.',
      'El ID EQUIPO parece una capacidad (GB): ¿columna corrida?'
    ])
  })

  it('el código queda como en los tickets', () => {
    expect(normalizarCodigo('  fae-cpu   0123 ')).toBe('FAE-CPU 0123')
  })
})

describe('cruzarResponsable', () => {
  const persona = (cedula: string, nombres: string): { cedula: string; palabras: Set<string> } => ({
    cedula,
    palabras: new Set(palabrasNombre(nombres))
  })
  const personas = [
    persona('1712345675', 'TOAPANTA PEREZ CARLOS ANDRES'),
    persona('0912345675', 'MUÑOZ LOPEZ ANA'),
    persona('0102030405', 'MUÑOZ RUIZ ANA MARIA')
  ]
  const grados = new Set(['SUBS', 'SGOS', 'CBOP'])

  it('encuentra a la persona sin el grado y sin importar el orden', () => {
    expect(cruzarResponsable('SUBS CARLOS TOAPANTA', personas, grados)).toBe('1712345675')
  })

  it('si hay varias o ninguna, lo dice', () => {
    expect(cruzarResponsable('CBOP ANA MUÑOZ', personas, grados)).toBe('varias')
    expect(cruzarResponsable('SGOS PEDRO NADIE', personas, grados)).toBeNull()
    expect(cruzarResponsable('SUBS', personas, grados)).toBeNull()
  })
})
