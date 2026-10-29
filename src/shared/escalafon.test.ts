import { describe, expect, it } from 'vitest'
import {
  columnasCompletas,
  columnasDe,
  columnasQueFaltan,
  normalizarCedula,
  normalizarSexo,
  normalizarTelefono,
  revisarFilas
} from './escalafon'

// Cédulas, nombres y teléfonos inventados (no son de personas reales)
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

describe('revisarFilas', () => {
  const columnas = columnasDe(ENCABEZADO)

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
  })
})
