import { describe, expect, it } from 'vitest'
import { htmlActa, partesDelActa } from './actaEntrega'
import type { Equipo, MovimientoEquipo } from '../shared/tipos'

const mov = (extra: Partial<MovimientoEquipo>): MovimientoEquipo => ({
  id: 15,
  fecha: '2026-11-16T15:30:00.000Z',
  tipo: 'CAMBIO DE CUSTODIO',
  deCustodio: 'SGOS. PEREZ JUAN',
  deCedula: '1710034065',
  aCustodio: 'CABO <LOPEZ>',
  aCedula: null,
  motivo: 'Pase de unidad',
  usuario: 'TÉCNICO UNO',
  pc: 'PC-TIC-1',
  ...extra
})

const equipo = {
  id: 1,
  codigo: 'FAE-0001',
  serial: '5CG123',
  tipo: 'LAPTOP',
  marca: 'HP',
  modelo: 'PROBOOK 440',
  nombre: 'PC-FINANZAS-01',
  procesador: 'Core i5',
  memoria: '8 GB',
  almacenamiento: '500 GB',
  reparto: 'COMACO',
  directoria: 'DIRTIC',
  seccion: 'REDES',
  mac: null,
  ip: null
} as unknown as Equipo

describe('acta de entrega-recepción', () => {
  it('quién entrega y quién recibe según el movimiento', () => {
    expect(partesDelActa(mov({})).entrega).toEqual({
      nombre: 'SGOS. PEREZ JUAN',
      cedula: '1710034065'
    })
    expect(partesDelActa(mov({})).recibe).toEqual({ nombre: 'CABO <LOPEZ>', cedula: null })
    const ingreso = partesDelActa(mov({ tipo: 'INGRESO', deCustodio: null, deCedula: null }))
    expect(ingreso.entrega.nombre).toBe('DEPARTAMENTO DE TIC')
    const reparacion = partesDelActa(mov({ tipo: 'A REPARACIÓN' }))
    expect([reparacion.titulo, reparacion.recibe.nombre]).toEqual([
      'ACTA DE ENTREGA PARA REPARACIÓN',
      'DEPARTAMENTO DE TIC'
    ])
    expect(partesDelActa(mov({ tipo: 'BAJA' })).titulo).toBe('ACTA DE ENTREGA-RECEPCIÓN PARA BAJA')
  })

  it('arma la hoja con el equipo, el motivo y las 3 firmas, sin dejar pasar HTML', () => {
    const html = htmlActa(mov({}), equipo, '', '')
    expect(html).toContain('N.º 15')
    expect(html).toContain('FAE-0001')
    expect(html).toContain('HP PROBOOK 440')
    expect(html).toContain('Pase de unidad')
    expect(html).toContain('C.I. 1710034065')
    expect(html).toContain('CABO &lt;LOPEZ&gt;')
    expect(html).not.toContain('<LOPEZ>')
    expect(html.match(/class="firma"/g)).toHaveLength(3)
  })
})
