import { app } from 'electron'
import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { X509Certificate } from 'crypto'

// Carpeta que solo cambia un administrador y que no se borra al actualizar el programa
export const carpetaComun = (): string =>
  join(process.env.CommonProgramFiles ?? 'C:\\Program Files\\Common Files', 'HelpDesk TI')

// Archivo que va junto al instalador de las PCs cliente; el instalador lo copia a carpetaComun como
// conexion-publica.json (build/installer.nsh)
export const CONEXION_PARA_CLIENTES = 'helpdesk-conexion.json'

// Con un servidor preparado por el asistente, la autoridad es la de ese servidor (carpetaComun). Si
// no, la que trae el instalador.
function archivoAutoridad(): string {
  const propio = join(carpetaComun(), 'conexion-publica.json')
  return existsSync(propio) ? propio : join(app.getAppPath(), 'resources', 'conexion-publica.json')
}

// Solo contiene confianza publica para el despliegue; ninguna clave del servidor.
export function autoridadInicio(): string {
  const perfil = JSON.parse(readFileSync(archivoAutoridad(), 'utf8')) as {
    version?: number
    ca?: string
  }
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
