import { describe, expect, it } from 'vitest'
import { ATAJOS_COLUMNAS, COLUMNAS_EQUIPO, columnasElegidas } from './columnasEquipo'
import type { Equipo } from './tipos'

describe('columnas del Reporte de equipos', () => {
  it('devuelve las elegidas en el orden de la lista e ignora lo que no es una columna', () => {
    expect(columnasElegidas(['memoria', 'directoria', 'nada']).map((c) => c.clave)).toEqual([
      'memoria',
      'directoria'
    ])
  })

  it('sin ninguna elegida van todas', () => {
    expect(columnasElegidas([])).toHaveLength(COLUMNAS_EQUIPO.length)
  })

  it('los atajos usan columnas que existen y no se repiten las claves', () => {
    const claves = COLUMNAS_EQUIPO.map((c) => c.clave)
    expect(new Set(claves).size).toBe(claves.length)
    for (const a of ATAJOS_COLUMNAS) {
      for (const c of a.claves) expect(claves).toContain(c)
    }
  })

  it('cada columna saca su valor del equipo', () => {
    const e = {
      codigoTic: 'TIC-00001',
      marca: 'HP',
      modelo: 'PRODESK',
      memoria: '8 GB',
      responsableCedula: null
    } as unknown as Equipo
    const valor = (clave: string): string =>
      COLUMNAS_EQUIPO.find((c) => c.clave === clave)!.valor(e)
    expect(valor('codigoTic')).toBe('TIC-00001')
    expect(valor('marcaModelo')).toBe('HP PRODESK')
    expect(valor('memoria')).toBe('8 GB')
    expect(valor('cedula')).toBe('')
  })
})
