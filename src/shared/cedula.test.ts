import { describe, expect, it } from 'vitest'
import { revisarCedula, validarCedula } from './cedula'

// Cedulas inventadas con su digito verificador correcto (no son de personas reales)
describe('validarCedula', () => {
  it('acepta cédulas con el dígito verificador correcto', () => {
    expect(validarCedula('1712345675')).toBe(true)
    expect(validarCedula('0912345675')).toBe(true)
    expect(validarCedula('0100000009')).toBe(true)
    expect(validarCedula('2400000010')).toBe(true)
  })

  it('acepta cédulas de Guayas que empiezan con 096', () => {
    expect(validarCedula('0965432107')).toBe(true)
  })

  it('rechaza si el dígito verificador no coincide', () => {
    expect(revisarCedula('1712345676')).toEqual({
      valida: false,
      motivo: 'No se pudo verificar, la cédula no es válida.'
    })
  })

  it('rechaza provincias que no existen', () => {
    expect(revisarCedula('0012345678').valida).toBe(false)
    expect(revisarCedula('2512345678').valida).toBe(false)
  })

  it('dice cuántos dígitos faltan', () => {
    expect(revisarCedula('171234')).toEqual({ valida: false, motivo: 'Faltan 4 dígitos.' })
  })

  it('rechaza letras', () => {
    expect(revisarCedula('17123A5675').valida).toBe(false)
  })
})
