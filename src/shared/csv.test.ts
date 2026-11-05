import { describe, expect, it } from 'vitest'
import { esExcel, leerCsv, separadorDe, textoDeCsv } from './csv'

// Datos inventados (no son de personas reales)
describe('leerCsv', () => {
  it('lee las filas separadas por comas con comillas', () => {
    const texto = '"CEDULA","NOMBRES"\r\n"0102030405","PEREZ, JUAN"\r\n'
    expect(leerCsv(texto)).toEqual([
      ['CEDULA', 'NOMBRES'],
      ['0102030405', 'PEREZ, JUAN']
    ])
  })

  it('lee las filas separadas por punto y coma, como las guarda Excel en español', () => {
    expect(leerCsv('CEDULA;NOMBRES\n0102030405;ÑAUPARI ANA')).toEqual([
      ['CEDULA', 'NOMBRES'],
      ['0102030405', 'ÑAUPARI ANA']
    ])
  })

  it('respeta las comillas dobles y los saltos de línea dentro de un campo', () => {
    expect(leerCsv('"a ""b""","línea 1\nlínea 2"\n')).toEqual([['a "b"', 'línea 1\nlínea 2']])
  })

  it('conserva los campos vacíos y el 0 inicial de la cédula', () => {
    expect(leerCsv('"","",0912345678\n')).toEqual([['', '', '0912345678']])
  })
})

describe('separadorDe', () => {
  it('no cuenta los separadores que están entre comillas', () => {
    expect(separadorDe('"a,b,c";"d"\n')).toBe(';')
    expect(separadorDe('"a;b;c","d"\n')).toBe(',')
  })
})

describe('textoDeCsv', () => {
  it('lee UTF-8 y quita la marca BOM', () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('AÉREA')])
    expect(textoDeCsv(bytes)).toBe('AÉREA')
  })

  it('si no es UTF-8, lo lee como texto de Windows sin perder las tildes', () => {
    // "AÉREA" en windows-1252: la É es el byte 0xC9
    expect(textoDeCsv(new Uint8Array([0x41, 0xc9, 0x52, 0x45, 0x41]))).toBe('AÉREA')
  })
})

describe('esExcel', () => {
  it('reconoce el .xlsx por su contenido y no por el nombre', () => {
    expect(esExcel(new Uint8Array([0x50, 0x4b, 3, 4]))).toBe(true)
    expect(esExcel(new TextEncoder().encode('"","FUERZA"'))).toBe(false)
  })
})
