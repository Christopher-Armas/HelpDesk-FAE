import { describe, expect, it } from 'vitest'
import { palabrasDeBusqueda } from './busquedaNombre'

describe('palabrasDeBusqueda', () => {
  it('deja las palabras en MAYÚSCULAS, sin tildes y con la Ñ', () => {
    expect(palabrasDeBusqueda('  josé   Muñoz ')).toEqual(['JOSE', 'MUÑOZ'])
    expect(palabrasDeBusqueda('Pérez-López, Ángel')).toEqual(['PEREZ', 'LOPEZ', 'ANGEL'])
  })

  it('no cuenta letras sueltas, números ni símbolos', () => {
    expect(palabrasDeBusqueda('a b juan 123 %')).toEqual(['JUAN'])
    expect(palabrasDeBusqueda("' OR 1=1 --")).toEqual(['OR'])
  })

  it('toma como máximo 6 palabras', () => {
    expect(palabrasDeBusqueda('aa bb cc dd ee ff gg hh')).toHaveLength(6)
  })
})
