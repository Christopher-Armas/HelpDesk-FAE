import { describe, expect, it } from 'vitest'
import { claveSegura, reglasClave } from './claves'

describe('reglasClave', () => {
  it('dice qué le falta a la clave', () => {
    const faltan = (clave: string): string[] =>
      reglasClave(clave)
        .filter((r) => !r.cumple)
        .map((r) => r.texto)
    expect(faltan('abc')).toEqual(['Al menos 8 caracteres', 'Una letra mayúscula', 'Un número'])
    expect(faltan('Con Espacio1')).toEqual(['Sin espacios'])
    expect(faltan('')).toContain('Sin espacios')
  })

  it('acepta una clave con mayúscula, minúscula y número, también con Ñ y tildes', () => {
    expect(claveSegura('Ñandú2026x')).toBe(true)
    expect(claveSegura('Propia2026')).toBe(true)
    expect(claveSegura('propia2026')).toBe(false)
  })
})
