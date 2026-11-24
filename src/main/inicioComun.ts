import { app } from 'electron'
import { readFileSync } from 'fs'
import { join } from 'path'
import { X509Certificate } from 'crypto'

// Solo contiene confianza publica para el despliegue; ninguna clave del servidor.
export function autoridadInicio(): string {
  const perfil = JSON.parse(
    readFileSync(join(app.getAppPath(), 'resources', 'conexion-publica.json'), 'utf8')
  ) as { version?: number; ca?: string }
  if (
    perfil.version !== 1 ||
    typeof perfil.ca !== 'string' ||
    perfil.ca.length > 16_384 ||
    /PRIVATE KEY/.test(perfil.ca)
  ) {
    throw new Error('TICs debe preparar el instalador para esta red.')
  }
  const ca = new X509Certificate(perfil.ca)
  if (!ca.ca || Date.parse(ca.validTo) <= Date.now()) {
    throw new Error('TICs debe renovar la preparación de esta red.')
  }
  return perfil.ca
}

export function direccionInterna(ip: string): boolean {
  const limpia = ip.replace(/^::ffff:/, '')
  return /^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(limpia)
}
