import { app, safeStorage } from 'electron'
import { readFileSync, writeFileSync } from 'fs'
import { dirname, isAbsolute, join } from 'path'
import type { ConnectionOptions } from 'tls'
import type { PoolConfig } from 'pg'

// config.json (no se sube a git):
// - "db": la conexión de la app, con el usuario limitado helpdesk_app.
// - "admin" (solo en la PC servidor y en las de desarrollo): postgres, para las migraciones, los
//   respaldos y los scripts de db/. La app nunca lo usa.
// La clave de "db" se guarda cifrada en "passwordCifrada" con safeStorage de Electron (en Windows, la
// protección de datos del usuario, DPAPI): copiada a otra PC u otro usuario no sirve. Si config.json
// trae la clave en "password", la app la cifra sola al abrir y la borra del archivo.
// Conexión cifrada (TLS): "db": { ..., "ssl": { "ca": "servidor-ca.crt" } }. El certificado lo crea
// db/servidor/seguridad_servidor.ps1 en la PC servidor y se copia junto a config.json.

interface ConexionGuardada extends Omit<PoolConfig, 'ssl'> {
  passwordCifrada?: string
  // Archivo del certificado de la autoridad del servidor (ruta relativa a config.json o absoluta)
  ssl?: { ca: string }
}
interface ArchivoConfig {
  db: ConexionGuardada
  admin?: PoolConfig
}

const ruta = join(app.getAppPath(), 'config.json')

function leer(): ArchivoConfig {
  return JSON.parse(readFileSync(ruta, 'utf-8')) as ArchivoConfig
}

// Cifrado de la conexión. Solo se acepta un servidor con un certificado firmado por la autoridad
// propia del HelpDesk (la de "ca"), así nadie en la red puede hacerse pasar por el servidor. No se
// revisa el nombre ni la IP del certificado porque la IP del servidor puede cambiar (la app la busca
// sola en la red); basta con que lo haya firmado esa autoridad, que solo existe en el servidor.
function datosTls(ssl: ConexionGuardada['ssl']): ConnectionOptions | undefined {
  if (!ssl?.ca) return undefined
  const archivoCa = isAbsolute(ssl.ca) ? ssl.ca : join(dirname(ruta), ssl.ca)
  return {
    ca: readFileSync(archivoCa, 'utf-8'),
    rejectUnauthorized: true,
    checkServerIdentity: () => undefined
  }
}

// Datos para conectarse. La clave cifrada se descifra recién al conectar (pg acepta la clave como
// función), cuando Electron ya está listo.
export function datosConexion(): PoolConfig {
  const { passwordCifrada, ssl, ...conexion } = leer().db
  const tls = datosTls(ssl)
  const base: PoolConfig = tls ? { ...conexion, ssl: tls } : conexion
  if (!passwordCifrada) return base
  let clave: string | null = null
  return {
    ...base,
    password: (): string => {
      if (clave === null) {
        try {
          clave = safeStorage.decryptString(Buffer.from(passwordCifrada, 'base64'))
        } catch {
          throw new Error(
            'La clave de config.json se cifró en otra PC o con otro usuario de Windows. ' +
              'Escríbala de nuevo en "password" y vuelva a abrir el programa.'
          )
        }
      }
      return clave
    }
  }
}

// Al abrir: si la clave está en texto plano, se cifra y se borra del archivo. Si no se puede (sin
// cifrado disponible o archivo de solo lectura), sigue funcionando como antes.
export function protegerClave(): void {
  try {
    const archivo = leer()
    const clave = archivo.db.password
    if (typeof clave !== 'string' || !clave || !safeStorage.isEncryptionAvailable()) return
    archivo.db.passwordCifrada = safeStorage.encryptString(clave).toString('base64')
    delete archivo.db.password
    writeFileSync(ruta, `${JSON.stringify(archivo, null, 2)}\n`)
  } catch {
    // Se intentará de nuevo la próxima vez que se abra
  }
}
