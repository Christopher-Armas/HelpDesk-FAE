import { describe, expect, it } from 'vitest'
import { telefonoValido } from './telefono'

// Numeros inventados (no son de personas reales)
describe('telefonoValido', () => {
  it('acepta celulares de 10 dígitos que empiezan con 09', () => {
    expect(telefonoValido('0991234567')).toBe(true)
  })

  it('acepta fijos de 9 dígitos con código de provincia 2 a 7', () => {
    expect(telefonoValido('022345678')).toBe(true)
    expect(telefonoValido('072345678')).toBe(true)
  })

  it('rechaza los formatos inválidos que hay en el escalafón', () => {
    expect(telefonoValido('0012345678')).toBe(false)
    expect(telefonoValido('0812345678')).toBe(false)
    expect(telefonoValido('0412345678')).toBe(false)
  })

  it('rechaza vacíos, letras y largos incorrectos', () => {
    expect(telefonoValido('')).toBe(false)
    expect(telefonoValido('09912345A7')).toBe(false)
    expect(telefonoValido('099123456')).toBe(false)
    expect(telefonoValido('09912345678')).toBe(false)
  })
})
