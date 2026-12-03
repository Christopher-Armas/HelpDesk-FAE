import { describe, expect, it } from 'vitest'
import { gruposReparto, ordenarSiglas, TODOS } from './repartoVista'

describe('vista por reparto (071)', () => {
  it('pone el reparto propio primero y el resto en orden', () => {
    expect(ordenarSiglas(['COMG', 'ESMA', 'AL11', 'COMG'], 'ESMA')).toEqual([
      'ESMA',
      'AL11',
      'COMG'
    ])
    expect(ordenarSiglas(['COMG', 'AL11'], null)).toEqual(['AL11', 'COMG'])
  })
  it('agrupa solo cuando se ven todos', () => {
    const lista = [{ sigla: 'COMG' }, { sigla: 'ESMA' }, { sigla: 'ESMA' }]
    expect(gruposReparto(lista, TODOS, 'ESMA').map((g) => [g.sigla, g.filas.length])).toEqual([
      ['ESMA', 2],
      ['COMG', 1]
    ])
    expect(gruposReparto(lista, 'ESMA', 'ESMA')).toEqual([{ sigla: null, filas: lista }])
  })
})
