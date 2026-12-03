import { describe, expect, it } from 'vitest'
import {
  descripcionConEquipoAsignar,
  descripcionConEquipoNuevo,
  equipoPorAsignar,
  equipoPorRegistrar
} from './equipoPorRegistrar'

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

describe('equipo por asignar', () => {
  it('lo guarda en la primera linea y no se confunde con uno por registrar', () => {
    const d = descripcionConEquipoAsignar('TIC-0452, a nombre del SGOS. PEREZ', 'Lento')
    expect(d).toBe('Equipo por asignar: TIC-0452, a nombre del SGOS. PEREZ\nLento')
    expect(equipoPorAsignar(d)).toBe('TIC-0452, a nombre del SGOS. PEREZ')
    expect(equipoPorRegistrar(d)).toBeNull()
  })
})
