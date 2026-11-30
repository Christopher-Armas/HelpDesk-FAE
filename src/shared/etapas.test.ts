import { describe, expect, it } from 'vitest'
import {
  colorDePlazo,
  cuandoEnPalabras,
  diaDePlazo,
  diasHasta,
  equipoPorDevolver,
  mesDePlazo,
  sumarMeses
} from './etapas'

const fecha = (texto: string): Date => new Date(`${texto}T10:00:00`)

describe('sumarMeses', () => {
  it('suma meses y se queda en el último día si el mes es más corto, como PostgreSQL', () => {
    expect(sumarMeses(fecha('2026-01-10'), 3)).toEqual(fecha('2026-04-10'))
    expect(sumarMeses(fecha('2026-01-31'), 1)).toEqual(fecha('2026-02-28'))
    expect(sumarMeses(fecha('2028-01-31'), 1)).toEqual(fecha('2028-02-29'))
    expect(sumarMeses(fecha('2026-11-30'), 3)).toEqual(fecha('2027-02-28'))
  })
})

describe('diaDePlazo', () => {
  it('el primer día es el día 1 y el plazo termina 30 días después', () => {
    const paso = diaDePlazo(fecha('2026-01-10'), 30, fecha('2026-01-10'))
    expect(paso).toEqual({ actual: 1, total: 30, fin: fecha('2026-02-09'), vencido: false })
  })

  it('el último día es el 30 y al día siguiente ya venció', () => {
    expect(diaDePlazo(fecha('2026-01-10'), 30, fecha('2026-02-08')).actual).toBe(30)
    expect(diaDePlazo(fecha('2026-01-10'), 30, fecha('2026-02-09'))).toMatchObject({
      actual: 30,
      vencido: true
    })
  })
})

describe('mesDePlazo', () => {
  it('cuenta los meses cumplidos y vence en la fecha de cierre', () => {
    expect(mesDePlazo(fecha('2026-01-10'), 3, fecha('2026-01-10'))).toEqual({
      actual: 1,
      total: 3,
      fin: fecha('2026-04-10'),
      vencido: false
    })
    expect(mesDePlazo(fecha('2026-01-10'), 3, fecha('2026-02-10')).actual).toBe(2)
    expect(mesDePlazo(fecha('2026-01-10'), 3, fecha('2026-03-20')).actual).toBe(3)
    expect(mesDePlazo(fecha('2026-01-10'), 3, fecha('2026-04-10')).vencido).toBe(true)
  })
})

describe('colorDePlazo', () => {
  it('verde con tiempo, amarillo al final y rojo vencido', () => {
    const color = (hoy: string): string =>
      colorDePlazo(diaDePlazo(fecha('2026-01-01'), 30, fecha(hoy)))
    expect(color('2026-01-05')).toBe('green')
    expect(color('2026-01-28')).toBe('gold')
    expect(color('2026-02-01')).toBe('red')
  })
})

describe('equipoPorDevolver', () => {
  const ticket = (
    estadoId: number,
    devuelto: string | null = null
  ): {
    estadoId: number
    equipoRecibidoEn: string | null
    equipoDevueltoEn: string | null
  } => ({
    estadoId,
    equipoRecibidoEn: fecha('2026-01-01').toISOString(),
    equipoDevueltoEn: devuelto
  })

  it('archivado con el equipo en TICs: sí', () => {
    expect(equipoPorDevolver(ticket(4), 7, fecha('2026-01-02'))).toBe(true)
  })

  it('cerrado por fin de año (NO SOLUCIONADO) con el equipo en TICs: sí', () => {
    expect(equipoPorDevolver(ticket(7), 7, fecha('2027-01-02'))).toBe(true)
    expect(equipoPorDevolver(ticket(7, '2027-01-03'), 7, fecha('2027-01-04'))).toBe(false)
  })

  it('en espera: solo cuando se cumplen los 7 días', () => {
    expect(equipoPorDevolver(ticket(3), 7, fecha('2026-01-07'))).toBe(false)
    expect(equipoPorDevolver(ticket(3), 7, fecha('2026-01-08'))).toBe(true)
  })

  it('ya devuelto, sin equipo o en proceso: no', () => {
    expect(equipoPorDevolver(ticket(4, '2026-01-09'), 7, fecha('2026-01-10'))).toBe(false)
    expect(
      equipoPorDevolver(
        { estadoId: 4, equipoRecibidoEn: null, equipoDevueltoEn: null },
        7,
        fecha('2026-01-10')
      )
    ).toBe(false)
    expect(equipoPorDevolver(ticket(2), 7, fecha('2026-01-20'))).toBe(false)
  })
})

describe('cuandoEnPalabras', () => {
  const hoy = fecha('2026-11-30')
  it('cuenta dias de calendario aunque cambie la hora', () => {
    expect(diasHasta(new Date('2026-12-01T00:30:00'), new Date('2026-11-30T23:50:00'))).toBe(1)
    expect(diasHasta(fecha('2026-12-18'), hoy)).toBe(18)
  })
  it('dice hoy, mañana, ayer, en N días y hace N días', () => {
    expect(cuandoEnPalabras(fecha('2026-11-30'), hoy)).toBe('hoy')
    expect(cuandoEnPalabras(fecha('2026-12-01'), hoy)).toBe('mañana')
    expect(cuandoEnPalabras(fecha('2026-11-29'), hoy)).toBe('ayer')
    expect(cuandoEnPalabras(fecha('2026-12-18'), hoy)).toBe('en 18 días')
    expect(cuandoEnPalabras(fecha('2026-11-27'), hoy)).toBe('hace 3 días')
  })
})
