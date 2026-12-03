import { describe, expect, it } from 'vitest'
import {
  categoriaSugerida,
  descripcionConServicio,
  esServicio,
  servicioDeDescripcion
} from './servicioAfectado'
import { descripcionConEquipoNuevo } from './equipoPorRegistrar'

describe('servicioAfectado', () => {
  it('pone el servicio en la primera linea y lo vuelve a leer', () => {
    const d = descripcionConServicio('impresora', '  no imprime ')
    expect(d).toBe('Servicio afectado: Impresora compartida\nno imprime')
    expect(servicioDeDescripcion(d)).toBe('impresora')
    expect(servicioDeDescripcion('no imprime')).toBeNull()
    expect(servicioDeDescripcion('Servicio afectado: Otra cosa\nx')).toBeNull()
  })

  it('solo acepta los servicios conocidos', () => {
    expect(esServicio('red')).toBe(true)
    expect(esServicio('toString')).toBe(false)
    expect(esServicio(3)).toBe(false)
  })

  it('propone la categoria segun el servicio o el equipo', () => {
    const sin = { equipoCodigo: null }
    expect(categoriaSugerida({ ...sin, descripcion: descripcionConServicio('red', 'x') })).toBe(
      'Red y Conectividad'
    )
    expect(categoriaSugerida({ ...sin, descripcion: descripcionConServicio('otro', 'x') })).toBe(
      'Software y Sistemas'
    )
    expect(categoriaSugerida({ equipoCodigo: 'TIC-1', descripcion: 'x' })).toBe(
      'Equipos de Cómputo'
    )
    expect(
      categoriaSugerida({ ...sin, descripcion: descripcionConEquipoNuevo('Laptop', 'x') })
    ).toBe('Equipos de Cómputo')
    expect(categoriaSugerida({ ...sin, descripcion: 'x' })).toBeNull()
  })
})
