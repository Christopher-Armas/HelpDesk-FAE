import { describe, expect, it } from 'vitest'
import { nombreHoja, numeroDelTicket } from './nombres'

describe('numeroDelTicket', () => {
  it('el número del año con 3 cifras y el año', () => {
    expect(numeroDelTicket({ numero: 1, anio: 2027 })).toBe('001/2027')
    expect(numeroDelTicket({ numero: 1234, anio: 2027 })).toBe('1234/2027')
  })
})

describe('nombreHoja', () => {
  it('lleva el número con 3 cifras, el año y el solicitante', () => {
    expect(nombreHoja({ numero: 13, anio: 2026, solicitante: 'CRNL PEREZ  LOPEZ JUAN' })).toBe(
      'Hoja de trabajo 013-2026 - CRNL PEREZ LOPEZ JUAN'
    )
  })

  it('quita lo que Windows no acepta en un nombre de archivo', () => {
    expect(nombreHoja({ numero: 7, anio: 2026, solicitante: 'SGOS. "ANA" / RUIZ' })).toBe(
      'Hoja de trabajo 007-2026 - SGOS. ANA RUIZ'
    )
  })
})
