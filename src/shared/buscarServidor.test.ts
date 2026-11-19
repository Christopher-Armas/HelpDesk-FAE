import { describe, expect, it } from 'vitest'
import { direccionesARevisar } from './buscarServidor'

const oficina = {
  address: '192.168.0.50',
  netmask: '255.255.255.0',
  family: 'IPv4',
  internal: false
}

describe('buscar el servidor en la red', () => {
  it('revisa las 253 otras PCs de la red, sin la propia', () => {
    const lista = direccionesARevisar([oficina])
    expect(lista).toHaveLength(253)
    expect(lista[0]).toBe('192.168.0.1')
    expect(lista).toContain('192.168.0.246')
    expect(lista).not.toContain('192.168.0.50')
    expect(lista).not.toContain('192.168.0.0')
    expect(lista).not.toContain('192.168.0.255')
  })

  it('primero la IP de antes, sin repetirla', () => {
    const lista = direccionesARevisar([oficina], ['192.168.0.246'])
    expect(lista[0]).toBe('192.168.0.246')
    expect(lista.filter((ip) => ip === '192.168.0.246')).toHaveLength(1)
  })

  it('con una red grande (255.255.0.0) revisa solo las 254 de su tramo', () => {
    const lista = direccionesARevisar([
      { ...oficina, address: '10.20.30.40', netmask: '255.255.0.0' }
    ])
    expect(lista).toHaveLength(253)
    expect(lista[0]).toBe('10.20.30.1')
  })

  it('no usa la red interna, IPv6 ni las direcciones sin red (169.254)', () => {
    expect(
      direccionesARevisar([
        { address: '127.0.0.1', netmask: '255.0.0.0', family: 'IPv4', internal: true },
        { address: 'fe80::1', netmask: 'ffff:ffff:ffff:ffff::', family: 'IPv6', internal: false },
        { address: '169.254.10.5', netmask: '255.255.0.0', family: 'IPv4', internal: false }
      ])
    ).toEqual([])
  })
})
