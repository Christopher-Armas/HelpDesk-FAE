import { describe, expect, it } from 'vitest'
import { problemaFrase } from './fraseRespaldo'

describe('frase de los respaldos', () => {
  it('acepta varias palabras, con tildes y signos', () => {
    expect(problemaFrase('Cóndor azul, 7 montañas')).toBeNull()
  })

  it.each([
    ['corta', 'Azul 7'],
    ['demasiado larga', 'abcdef 12345 '.repeat(9) + 'x'],
    ['con un espacio al final', 'condor azul 2026 '],
    ['con dos espacios seguidos', 'condor  azul 2026'],
    ['con un salto de linea', 'condor azul\n2026'],
    ['con una letra de otro teclado', 'condor azul ж 2026'],
    ['repetida', 'aaaaaaaaaaaaaaa']
  ])('rechaza una frase %s', (_caso, frase) => {
    expect(problemaFrase(frase)).not.toBeNull()
  })
})
