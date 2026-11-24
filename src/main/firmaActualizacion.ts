import { createHash, createPrivateKey, createPublicKey, sign, verify, type KeyObject } from 'crypto'
import { createReadStream } from 'fs'
import { CLAVE_PUBLICA_FIRMA } from './clavePublicaFirma'

// Firma de las actualizaciones (2026-11-19). TICs firma con su clave privada (cifrada con su frase)
// el texto "helpdesk-ti|version|huella"; cada PC lo revisa con la clave publica que trae el
// programa. Asi, aunque alguien escribiera en la base un instalador falso, ninguna PC lo instala.

export const hayClaveFirma = (): boolean => CLAVE_PUBLICA_FIRMA.trim().length > 0

// Huella SHA-256 de un archivo, leyendolo por partes (el instalador pesa unos 120 MB)
export function huellaArchivo(ruta: string): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const h = createHash('sha256')
    createReadStream(ruta)
      .on('data', (d) => h.update(d))
      .on('error', rechazar)
      .on('end', () => resolver(h.digest('hex')))
  })
}

// Abre la clave privada del archivo .pem con su frase
export function abrirClavePrivada(clavePrivadaPem: string, frase: string): KeyObject {
  try {
    return createPrivateKey({ key: clavePrivadaPem, format: 'pem', passphrase: frase })
  } catch {
    throw new Error(
      'La frase de la clave de firma no es la correcta, o el archivo no es esa clave.'
    )
  }
}

export function firmarCon(clave: KeyObject, texto: string): string {
  return sign(null, Buffer.from(texto, 'utf8'), clave).toString('base64')
}

export function firmar(clavePrivadaPem: string, frase: string, texto: string): string {
  return firmarCon(abrirClavePrivada(clavePrivadaPem, frase), texto)
}

// Si una clave privada es la pareja de la clave publica que trae el programa: firma un texto de
// prueba y lo revisa con la publica
export function esLaClaveDeTics(clave: KeyObject): boolean {
  const prueba = `helpdesk-ti|prueba|${Date.now()}`
  return firmaValida(prueba, firmarCon(clave, prueba))
}

export function firmaValida(
  texto: string,
  firmaBase64: string,
  clavePublicaPem: string = CLAVE_PUBLICA_FIRMA
): boolean {
  if (!clavePublicaPem.trim()) return false
  try {
    return verify(
      null,
      Buffer.from(texto, 'utf8'),
      createPublicKey(clavePublicaPem),
      Buffer.from(firmaBase64, 'base64')
    )
  } catch {
    return false
  }
}
