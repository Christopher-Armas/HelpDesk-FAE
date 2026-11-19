import { describe, expect, it } from 'vitest'
import { esInesperado, formatearEntrada, leerEntradas, limpiarDatos } from './registroErrores'

describe('registro de errores', () => {
  it('tapa cédulas, teléfonos y correos', () => {
    expect(limpiarDatos('Key (cedula)=(1712345678) already exists')).toBe(
      'Key (cedula)=(…) already exists'
    )
    expect(limpiarDatos('no se encontró 1712345678 ni 0991234567')).toBe(
      'no se encontró [número] ni [número]'
    )
    expect(limpiarDatos('falló el envío a juan.perez@fae.mil.ec')).toBe('falló el envío a [correo]')
  })

  it('deja los números cortos (líneas, códigos de error, horas)', () => {
    expect(limpiarDatos('error 23505 en la línea 42 a las 10:15')).toBe(
      'error 23505 en la línea 42 a las 10:15'
    )
  })

  it('guarda una entrada por línea y la vuelve a leer', () => {
    const linea = formatearEntrada({
      fecha: '2026-11-19 09:00:00',
      nivel: 'ERROR',
      donde: 'IPC tickets:guardar',
      que: 'TypeError: x is undefined\n    at guardar (tickets.ts:10)\tcédula 1712345678'
    })
    expect(linea.split('\n')).toHaveLength(1)
    expect(leerEntradas(`basura\n${linea}\n`)).toEqual([
      {
        fecha: '2026-11-19 09:00:00',
        nivel: 'ERROR',
        donde: 'IPC tickets:guardar',
        que: 'TypeError: x is undefined at guardar (tickets.ts:10) cédula [número]'
      }
    ])
  })

  it('no anota los avisos para la persona, sí las fallas', () => {
    expect(esInesperado(new Error('La cédula no existe'))).toBe(false)
    expect(
      esInesperado(Object.assign(new Error('Ya tiene un ticket abierto'), { code: 'P0001' }))
    ).toBe(false)
    expect(esInesperado(new TypeError('x is undefined'))).toBe(true)
    expect(
      esInesperado(Object.assign(new Error('connection refused'), { code: 'ECONNREFUSED' }))
    ).toBe(true)
    expect(esInesperado(Object.assign(new Error('duplicate key'), { code: '23505' }))).toBe(true)
    expect(esInesperado('texto suelto')).toBe(true)
  })
})
