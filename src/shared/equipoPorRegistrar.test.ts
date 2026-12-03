import { describe, expect, it } from 'vitest'
import { descripcionConEquipoNuevo, equipoPorRegistrar } from './equipoPorRegistrar'

describe('equipo por registrar', () => {
  it('lo guarda en la primera linea y lo vuelve a leer', () => {
    const d = descripcionConEquipoNuevo(' Laptop Dell, TIC-0452 ', 'No enciende')
    expect(d).toBe('Equipo por registrar: Laptop Dell, TIC-0452\nNo enciende')
    expect(equipoPorRegistrar(d)).toBe('Laptop Dell, TIC-0452')
  })
  it('una orden comun no lo trae', () => {
    expect(equipoPorRegistrar('No hay internet')).toBeNull()
    expect(equipoPorRegistrar(null)).toBeNull()
  })
})
