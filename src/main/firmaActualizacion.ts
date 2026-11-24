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

// Si una clave privada es la pareja de una clave publica (por defecto, la que trae el programa):
// firma un texto de prueba y lo revisa con la publica
export function esLaClaveDeTics(clave: KeyObject, clavePublicaPem = CLAVE_PUBLICA_FIRMA): boolean {
  const prueba = `helpdesk-ti|prueba|${Date.now()}`
  return firmaValida(prueba, firmarCon(clave, prueba), clavePublicaPem)
}

// Lo que firma la clave vigente al pasar a una clave nueva (rotacion, migracion 055)
export const textoClaveNueva = (clavePublicaPem: string): string =>
  `helpdesk-ti|clave|${clavePublicaPem.trim()}`

// La clave publica vigente: empieza por la que trae el programa y sigue la cadena de claves de la
// base; una clave nueva vale solo si la firmo la vigente. Las filas que no pasan se ignoran.
export function claveVigenteDeLaCadena(cadena: { clave_publica: string; firma: string }[]): string {
  let vigente = CLAVE_PUBLICA_FIRMA
  for (const fila of cadena) {
    if (firmaValida(textoClaveNueva(fila.clave_publica), fila.firma, vigente)) {
      vigente = fila.clave_publica.trim()
    }
  }
  return vigente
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
