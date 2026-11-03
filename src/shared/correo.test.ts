import { describe, expect, it } from 'vitest'
import { correoValido, normalizarCorreo } from './correo'

describe('correo', () => {
  it('acepta un correo institucional con mayúsculas o espacios alrededor', () => {
    expect(correoValido(' Juan.Perez@FAE.mil.ec ')).toBe(true)
    expect(normalizarCorreo(' Juan.Perez@FAE.mil.ec ')).toBe('juan.perez@fae.mil.ec')
  })

  it('rechaza lo que no tiene forma de correo', () => {
    expect(correoValido('juan perez')).toBe(false)
    expect(correoValido('juan@fae')).toBe(false)
    expect(correoValido('juan @fae.mil.ec')).toBe(false)
  })
})
