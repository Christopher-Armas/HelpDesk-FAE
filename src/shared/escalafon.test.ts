import { describe, expect, it } from 'vitest'
import {
  buscarTitulos,
  columnasCompletas,
  columnasDe,
  columnasQueFaltan,
  mensajeSinTitulos,
  normalizarCedula,
  normalizarSexo,
  normalizarTelefono,
  revisarFilas
} from './escalafon'

// Cedulas, nombres y telefonos inventados (no son de personas reales)
const ENCABEZADO = [
  'ORD.',
  'REPARTO',
  'GRADO',
  'NOMBRES',
  'NOMBRES',
  'SEXO',
  'CLASIFICACIÓN',
  'CEDULA',
  'TELEF.',
  'EDAD'
]
const fila = (
  cedula: string,
  telefono = '0991234567',
  extra: Partial<Record<number, string>> = {}
): string[] => {
  const f = [
    '1',
    'COMG',
    'SLDO',
    'PEREZ  LOPEZ JUAN',
    'PEREZ  LOPEZ JUAN',
    'M',
    'ARMA',
    cedula,
    telefono,
    '30'
  ]
  for (const [i, v] of Object.entries(extra)) f[Number(i)] = v as string
  return f
}

describe('columnasDe', () => {
  it('encuentra las columnas por su título, aunque haya más columnas o tildes', () => {
    const c = columnasDe(ENCABEZADO)
    expect(c).toEqual({ reparto: 1, grado: 2, nombres: 3, sexo: 5, cedula: 7, telefono: 8 })
    expect(columnasCompletas(c)).toBe(true)
  })

  it('reconoce otras formas de escribir los títulos', () => {
    const c = columnasDe([
      'N° CÉDULA',
      'APELLIDOS Y NOMBRES',
      'Género',
      'GRADO MILITAR',
      'REPARTO / UNIDAD',
      'TELÉFONO CELULAR'
    ])
    expect(c).toEqual({ cedula: 0, nombres: 1, sexo: 2, grado: 3, reparto: 4, telefono: 5 })
  })

  it('dice qué columnas faltan', () => {
    const c = columnasDe(['NOMBRES', 'Teléfono'])
    expect(columnasCompletas(c)).toBe(false)
    expect(columnasQueFaltan(c)).toEqual(['CEDULA', 'SEXO', 'GRADO', 'REPARTO'])
  })
})

describe('normalizar', () => {
  it('devuelve el 0 que Excel le quita a la cédula', () => {
    expect(normalizarCedula('912345675')).toBe('0912345675')
    expect(normalizarCedula(' 1712345675 ')).toBe('1712345675')
  })

  it('arregla la cédula que Excel deja como "1712345675.0" o "1,71234568E+09"', () => {
    expect(normalizarCedula('1712345675.0')).toBe('1712345675')
    expect(normalizarCedula('912345675,00')).toBe('0912345675')
    expect(normalizarCedula('1.712345675E+09')).toBe('1712345675')
    expect(normalizarTelefono('991234567.0')).toBe('0991234567')
  })

  it('limpia teléfonos: letra O, espacios, guiones, varios números y basura', () => {
    expect(normalizarTelefono('O99 123-4567')).toBe('0991234567')
    expect(normalizarTelefono('991234567')).toBe('0991234567')
    expect(normalizarTelefono('22345678')).toBe('022345678')
    expect(normalizarTelefono('12345 / 0991234567')).toBe('0991234567')
    expect(normalizarTelefono('S/N')).toBeNull()
    expect(normalizarTelefono('-1')).toBeNull()
    expect(normalizarTelefono('0000000')).toBeNull()
    expect(normalizarTelefono('')).toBeNull()
  })

  it('acepta el sexo escrito de varias formas', () => {
    expect(normalizarSexo('m')).toBe('M')
    expect(normalizarSexo('Femenino')).toBe('F')
    expect(normalizarSexo('X')).toBeNull()
  })
})

describe('buscarTitulos', () => {
  it('encuentra la fila de títulos debajo de los encabezados de la hoja', () => {
    const filas = [['FUERZA AÉREA ECUATORIANA'], ['ESCALAFÓN'], [], ENCABEZADO, fila('1712345675')]
    const b = buscarTitulos(filas)
    expect(b.encontrada && b.fila).toBe(4)
  })

  it('si no están todos, dice en qué fila y qué falta', () => {
    const b = buscarTitulos([['TITULO'], ['CEDULA', 'NOMBRES', 'SEXO']])
    expect(b).toEqual({ encontrada: false, fila: 2, faltan: ['GRADO', 'REPARTO'] })
    expect(mensajeSinTitulos(b as { fila: number; faltan: string[] })).toMatch(
      /La fila 2 .* le falta: GRADO, REPARTO/
    )
  })
})

describe('revisarFilas', () => {
  const columnas = columnasDe(ENCABEZADO)

  it('junta APELLIDOS y NOMBRES cuando vienen en columnas separadas', () => {
    const c = columnasDe(['CEDULA', 'APELLIDOS', 'NOMBRES', 'SEXO', 'GRADO', 'REPARTO'])
    const { validas } = revisarFilas(
      [['1712345675', 'PEREZ LOPEZ', 'JUAN CARLOS', 'M', 'SLDO', 'COMG']],
      c,
      2
    )
    expect(validas[0].nombres).toBe('PEREZ LOPEZ JUAN CARLOS')
  })

  it('deja las filas buenas limpias y salta las vacías', () => {
    const { validas, errores } = revisarFilas(
      [fila('912345675', 'O991234567'), ['', '', ''], fila('1712345675', 'SN')],
      columnas,
      5
    )
    expect(errores).toEqual([])
    expect(validas).toEqual([
      {
        cedula: '0912345675',
        nombres: 'PEREZ LOPEZ JUAN',
        sexo: 'M',
        telefono: '0991234567',
        grado: 'SLDO',
        reparto: 'COMG'
      },
      expect.objectContaining({ cedula: '1712345675', telefono: null })
    ])
  })

  it('separa las filas con error y dice en qué fila del Excel están', () => {
    const { validas, errores } = revisarFilas(
      [
        fila('1712345675'),
        fila('1712345676'),
        fila('1712345675'),
        fila('', '', { 3: 'SIN CEDULA' }),
        fila('0912345675', '', { 2: '' }),
        fila('0912345675', '', { 5: 'X' })
      ],
      columnas,
      5
    )
    expect(validas.map((v) => v.cedula)).toEqual(['1712345675'])
    expect(errores.map((e) => [e.fila, e.motivo])).toEqual([
      [6, 'Cédula inválida: No se pudo verificar, la cédula no es válida.'],
      [7, 'Cédula repetida (ya está en la fila 5).'],
      [8, 'Sin cédula.'],
      [9, 'Sin grado.'],
      [10, 'Sexo desconocido: "X" (debe ser M o F).']
    ])
    // El nombre sale aunque la cedula este mal o falte
    expect(errores.map((e) => e.nombres)).toEqual([
      'PEREZ LOPEZ JUAN',
      'PEREZ LOPEZ JUAN',
      'SIN CEDULA',
      'PEREZ LOPEZ JUAN',
      'PEREZ LOPEZ JUAN'
    ])
  })
})
