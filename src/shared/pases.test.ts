import { describe, expect, it } from 'vitest'
import { diasDelPase, entregasDe, fechaValida } from './pases'

describe('pases', () => {
  it('arma las entregas y omite los equipos que se quedan', () => {
    expect(
      entregasDe([{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }], {
        1: { accion: 'entregar', cedula: '1710000009' },
        2: { accion: 'bodega', cedula: null },
        3: { accion: 'queda', cedula: null }
      })
    ).toEqual([{ id: 1, cedula: '1710000009' }, { id: 2 }])
  })

  it('avisa si falta la persona que recibe', () => {
    expect(entregasDe([{ id: 1 }], { 1: { accion: 'entregar', cedula: null } })).toBeNull()
  })

  it('cuenta los días desde la fecha del pase', () => {
    const hoy = new Date(2026, 11, 7, 23, 30)
    expect(diasDelPase('2026-11-07', hoy)).toBe(30)
    expect(diasDelPase('2026-12-20', hoy)).toBe(0)
  })

  it('rechaza fechas que no existen', () => {
    expect(fechaValida('2026-12-10')).toBe(true)
    expect(fechaValida('2026-02-30')).toBe(false)
    expect(fechaValida('10/12/2026')).toBe(false)
  })
})
