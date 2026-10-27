import { describe, expect, it } from 'vitest'
import { distancia, parecidos, sonido } from './parecido'

const lista = [
  { id: 1, nombre: 'BAMAS' },
  { id: 2, nombre: 'DIGTIC' },
  { id: 3, nombre: 'DIRACE' },
  { id: 4, nombre: 'SOPORTE' }
]

describe('parecido', () => {
  it('las letras que suenan igual cuentan como la misma', () => {
    expect(sonido('VAMAS')).toBe(sonido('BAMAS'))
    expect(sonido('DIJTIC')).not.toBe(sonido('DIGTIC'))
    expect(sonido('ZONA')).toBe(sonido('SONA'))
    expect(sonido('HORA')).toBe(sonido('ORA'))
  })

  it('cuenta las letras de diferencia', () => {
    expect(distancia('BAMAS', 'BAMAS')).toBe(0)
    expect(distancia('BAMAS', 'BAMA')).toBe(1)
    expect(distancia('DIGTIC', 'DIJTIC')).toBe(1)
  })

  it('avisa VAMAS por BAMAS y DIJTIC por DIGTIC', () => {
    expect(parecidos('VAMAS', lista).map((p) => p.nombre)).toEqual(['BAMAS'])
    expect(parecidos('DIJTIC', lista).map((p) => p.nombre)).toEqual(['DIGTIC'])
    expect(parecidos('SOPORTES', lista).map((p) => p.nombre)).toEqual(['SOPORTE'])
  })

  it('no avisa por nombres distintos ni por el mismo nombre', () => {
    expect(parecidos('COMAC', lista)).toEqual([])
    expect(parecidos('BAMAS', lista)).toEqual([])
  })
})
