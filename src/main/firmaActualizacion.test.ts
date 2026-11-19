import { describe, expect, it } from 'vitest'
import { generateKeyPairSync } from 'crypto'
import { firmaValida, firmar } from './firmaActualizacion'
import { textoFirmado } from '../shared/versiones'

// Un par de claves de prueba, como el que crea scripts/crear_clave_firma.mjs
const { publicKey, privateKey } = generateKeyPairSync('ed25519', {
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: {
    type: 'pkcs8',
    format: 'pem',
    cipher: 'aes-256-cbc',
    passphrase: 'frase de prueba'
  }
})
const huella = 'a'.repeat(64)

describe('firma de las actualizaciones', () => {
  it('acepta lo firmado con la clave de TICs', () => {
    const firma = firmar(privateKey, 'frase de prueba', textoFirmado('1.0.1', huella))
    expect(firmaValida(textoFirmado('1.0.1', huella), firma, publicKey)).toBe(true)
  })

  it('rechaza otro instalador, otra versión o una firma inventada', () => {
    const firma = firmar(privateKey, 'frase de prueba', textoFirmado('1.0.1', huella))
    expect(firmaValida(textoFirmado('1.0.1', 'b'.repeat(64)), firma, publicKey)).toBe(false)
    expect(firmaValida(textoFirmado('1.0.2', huella), firma, publicKey)).toBe(false)
    expect(firmaValida(textoFirmado('1.0.1', huella), 'F'.repeat(88), publicKey)).toBe(false)
  })

  it('sin la clave pública no acepta nada', () => {
    const firma = firmar(privateKey, 'frase de prueba', textoFirmado('1.0.1', huella))
    expect(firmaValida(textoFirmado('1.0.1', huella), firma, '')).toBe(false)
  })

  it('con la frase equivocada lo dice claro', () => {
    expect(() => firmar(privateKey, 'otra frase', 'x')).toThrow(/frase de la clave de firma/)
  })
})
