import { describe, expect, it } from 'vitest'
import { nombreHoja } from './nombres'

describe('nombreHoja', () => {
  it('lleva el número con 3 cifras, el año y el solicitante', () => {
    expect(nombreHoja(13, '2026-11-02T17:02:00Z', 'CRNL PEREZ  LOPEZ JUAN')).toBe(
      'Hoja de trabajo 013-2026 - CRNL PEREZ LOPEZ JUAN'
    )
  })

  it('quita lo que Windows no acepta en un nombre de archivo', () => {
    expect(nombreHoja(7, '2026-01-15T10:00:00Z', 'SGOS. "ANA" / RUIZ')).toBe(
      'Hoja de trabajo 007-2026 - SGOS. ANA RUIZ'
    )
  })
})
