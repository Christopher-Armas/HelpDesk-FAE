import { describe, expect, it } from 'vitest'
import { candidatosCorreo, opcionesCorreo, sugerirCorreo } from './correoInstitucional'

describe('correo institucional sugerido', () => {
  it('inicial del primer nombre y primer apellido, sin tildes ni enes', () => {
    expect(sugerirCorreo('MAZON VILLOTA MARCIA ANGELICA', [])).toBe('mmazon@fae.mil.ec')
    expect(sugerirCorreo('LOGROÑO NARANJO JOHNNY EFRAIN', [])).toBe('jlogrono@fae.mil.ec')
  })
  it('si el corto ya es de otra persona, el nombre completo', () => {
    expect(sugerirCorreo('ANDRADE ALBUJA JAIME RAMIRO', ['jandrade'])).toBe(
      'jaimeandrade@fae.mil.ec'
    )
  })
  it('con muchas personas de la misma inicial y apellido, primero el nombre completo', () => {
    expect(opcionesCorreo('LOPEZ CHAMORRO LUIS ANIBAL', [], 4)[0]).toBe('luislopez@fae.mil.ec')
  })
  it('apellidos compuestos y opciones del segundo nombre', () => {
    expect(candidatosCorreo('DE LA TORRE PAEZ ANA MARIA')[0]).toBe('adelatorre')
    expect(candidatosCorreo('VALENZUELA MENCIAS ALFREDO FERNANDO')).toContain('fvalenzuela')
  })
  it('sin nombre no sugiere nada', () => {
    expect(sugerirCorreo('', [])).toBeNull()
  })
})
