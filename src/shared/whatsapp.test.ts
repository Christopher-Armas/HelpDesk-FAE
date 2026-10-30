import { describe, expect, it } from 'vitest'
import { ESTADOS } from './tipos'
import { direccionWhatsApp, mensajesWhatsApp, numeroWhatsApp } from './whatsapp'

// Ticket y teléfonos inventados
const ticket = {
  id: 7,
  estadoId: ESTADOS.EN_PROCESO as number,
  solicitante: 'PEREZ LOPEZ JUAN',
  motivoEspera: null,
  equipoRecibidoEn: null,
  equipoDevueltoEn: null
}
const claves = (t: Parameters<typeof mensajesWhatsApp>[0]): string[] =>
  mensajesWhatsApp(t).map((m) => m.clave)

describe('numeroWhatsApp', () => {
  it('pasa un celular al formato internacional y rechaza fijos e inválidos', () => {
    expect(numeroWhatsApp('0991234567')).toBe('593991234567')
    expect(numeroWhatsApp(' 0991234567 ')).toBe('593991234567')
    expect(numeroWhatsApp('022345678')).toBeNull()
    expect(numeroWhatsApp('099123')).toBeNull()
    expect(numeroWhatsApp(null)).toBeNull()
  })

  it('arma la dirección con el texto codificado', () => {
    expect(direccionWhatsApp('593991234567', 'Hola, N.º 7')).toBe(
      'https://wa.me/593991234567?text=Hola%2C%20N.%C2%BA%207'
    )
  })
})

describe('mensajesWhatsApp', () => {
  it('ofrece los mensajes que tienen sentido según el estado', () => {
    expect(claves(ticket)).toEqual(['recibido', 'contacto'])
    expect(claves({ ...ticket, equipoRecibidoEn: '2026-10-30' })).toEqual([
      'listo',
      'recibido',
      'contacto'
    ])
    expect(
      claves({ ...ticket, estadoId: ESTADOS.ARCHIVADO, equipoRecibidoEn: '2026-10-30' })
    ).toEqual(['retirar', 'contacto'])
    expect(claves({ ...ticket, estadoId: ESTADOS.SOLUCIONADO })).toEqual([
      'solucionado',
      'contacto'
    ])
    expect(claves({ ...ticket, estadoId: ESTADOS.ANULADO })).toEqual(['contacto'])
  })

  it('pone el número del ticket con 3 cifras, el nombre y el motivo de la espera', () => {
    const [espera] = mensajesWhatsApp({
      ...ticket,
      estadoId: ESTADOS.EN_ESPERA,
      motivoEspera: 'falta el repuesto'
    })
    expect(espera.texto).toContain('PEREZ LOPEZ JUAN')
    expect(espera.texto).toContain('N.º 007')
    expect(espera.texto).toContain('en espera: falta el repuesto')
  })
})
