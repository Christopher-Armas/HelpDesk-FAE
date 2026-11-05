import { describe, expect, it } from 'vitest'
import { decodificarCsv, detectarSeparador, leerCsv } from './csv'

// Datos inventados
const bytes = (...partes: (number[] | string)[]): Uint8Array =>
  new Uint8Array(partes.flatMap((p) => (typeof p === 'string' ? [...Buffer.from(p, 'utf8')] : p)))

describe('decodificarCsv', () => {
  it('lee UTF-8 con y sin BOM', () => {
    expect(decodificarCsv(bytes([0xef, 0xbb, 0xbf], 'PEÑA;JOSÉ'))).toBe('PEÑA;JOSÉ')
    expect(decodificarCsv(bytes('PEÑA;JOSÉ'))).toBe('PEÑA;JOSÉ')
  })

  it('lee el ANSI de Windows que guarda Excel (Ñ = D1, É = C9)', () => {
    expect(decodificarCsv(new Uint8Array([0x50, 0x45, 0xd1, 0x41, 0x3b, 0xc9]))).toBe('PEÑA;É')
  })

  it('lee UTF-16 con BOM', () => {
    const texto = Buffer.from('﻿PEÑA;1', 'utf16le')
    expect(decodificarCsv(new Uint8Array(texto))).toBe('PEÑA;1')
  })
})

describe('detectarSeparador', () => {
  it('reconoce punto y coma, coma y tabulador', () => {
    expect(detectarSeparador('CEDULA;NOMBRES;SEXO\n1;A;M')).toBe(';')
    expect(detectarSeparador('CEDULA,NOMBRES,SEXO\n1,A,M')).toBe(',')
    expect(detectarSeparador('CEDULA\tNOMBRES\tSEXO\n1\tA\tM')).toBe('\t')
  })

  it('no cuenta las comas que están entre comillas', () => {
    expect(detectarSeparador('CEDULA;"PEREZ, JUAN";M\n1;"LOPEZ, ANA";F')).toBe(';')
  })
})

describe('leerCsv', () => {
  it('separa filas y celdas con cualquier fin de línea', () => {
    expect(leerCsv('A;B\r\n1;2\n3;4\r5;6')).toEqual([
      ['A', 'B'],
      ['1', '2'],
      ['3', '4'],
      ['5', '6']
    ])
  })

  it('respeta las comillas: separador, salto de línea y comillas dobles dentro', () => {
    expect(leerCsv('"PEREZ; JUAN";"dice ""hola""";"línea 1\nlínea 2"\n', ';')).toEqual([
      ['PEREZ; JUAN', 'dice "hola"', 'línea 1\nlínea 2']
    ])
  })

  it('guarda las celdas vacías y la última fila sin salto de línea', () => {
    expect(leerCsv('A;;C\n1;2;')).toEqual([
      ['A', '', 'C'],
      ['1', '2', '']
    ])
  })
})
