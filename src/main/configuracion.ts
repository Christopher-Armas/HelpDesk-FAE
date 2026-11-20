import { app, safeStorage } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { dirname, isAbsolute, join } from 'path'
import type { ConnectionOptions } from 'tls'
import type { PoolConfig } from 'pg'

// config.json (no se sube a git):
// - "db": la conexion de la app, con el usuario limitado helpdesk_app.
// - "admin" (solo en la PC servidor y en las de desarrollo): postgres, para las migraciones, los
//   respaldos y los scripts de db/. La app nunca lo usa.
// La clave de "db" se guarda cifrada en "passwordCifrada" con safeStorage de Electron (en Windows, la
// proteccion de datos del usuario, DPAPI): copiada a otra PC u otro usuario no sirve. Si config.json
// trae la clave en "password", la app la cifra sola al abrir y la borra del archivo.
// Conexion cifrada (TLS): "db": { ..., "ssl": { "ca": "servidor-ca.crt" } }. El certificado lo crea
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

// Donde esta config.json (2026-11-19):
// - En desarrollo, junto al codigo, como siempre.
// - Instalado, en la carpeta de datos del usuario (%APPDATA%\helpdesk-ti): se puede escribir (aqui
//   se cifra la clave) y no se borra al actualizar. Tambien se acepta junto al .exe. Dentro del
//   programa instalado (app.asar) no puede ir: no se puede escribir ni lo leen los scripts.
export function rutaConfig(): string {
  if (!app.isPackaged) return join(app.getAppPath(), 'config.json')
  const candidatas = [
    join(app.getPath('userData'), 'config.json'),
    join(dirname(process.execPath), 'config.json')
  ]
  return candidatas.find((c) => existsSync(c)) ?? candidatas[0]
}

function leer(): ArchivoConfig {
  return JSON.parse(readFileSync(rutaConfig(), 'utf-8')) as ArchivoConfig
}

// Si config.json falta o esta danado, la app no se cae al cargar: lo anota aqui y al abrir lo
// explica con una ventana (index.ts). Antes se cerraba sin decir nada.
let problema: string | null = null
export const problemaConfig = (): string | null => problema

// Cifrado de la conexion. Solo se acepta un servidor con un certificado firmado por la autoridad
// propia del HelpDesk (la de "ca"), asi nadie en la red puede hacerse pasar por el servidor. No se
// revisa el nombre ni la IP del certificado porque la IP del servidor puede cambiar (se corrige en
// config.json; la app todavia no la busca sola en la red); basta con que lo haya firmado esa
// autoridad, que solo existe en el servidor.
function datosTls(ssl: ConexionGuardada['ssl']): ConnectionOptions | undefined {
  if (!ssl?.ca) return undefined
  const archivoCa = isAbsolute(ssl.ca) ? ssl.ca : join(dirname(rutaConfig()), ssl.ca)
  return {
    ca: readFileSync(archivoCa, 'utf-8'),
    rejectUnauthorized: true,
    checkServerIdentity: () => undefined
  }
}

// Datos para conectarse. La clave cifrada se descifra recien al conectar (pg acepta la clave como
// funcion), cuando Electron ya esta listo.
export function datosConexion(): PoolConfig {
  let db: ConexionGuardada
  try {
    const archivo = leer()
    if (!archivo?.db?.host) throw new Error('sin "db"')
    db = archivo.db
  } catch (err) {
    problema = !existsSync(rutaConfig())
      ? 'No se encontró el archivo de configuración (config.json).'
      : `El archivo de configuración (config.json) está dañado o incompleto (${err instanceof Error ? err.message : err}).`
    return {}
  }
  const { passwordCifrada, ssl, ...conexion } = db
  let tls: ConnectionOptions | undefined
  try {
    tls = datosTls(ssl)
  } catch {
    problema = `No se encontró el certificado del servidor (${ssl?.ca}) junto a config.json.`
    return {}
  }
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

// El servidor cambio de IP y se encontro solo en la red (conexion.ts): se guarda la nueva para la
// proxima vez que se abra. Si no se puede escribir, se seguira buscando al abrir.
export function guardarHostServidor(host: string): void {
  try {
    const archivo = leer()
    archivo.db.host = host
    writeFileSync(rutaConfig(), `${JSON.stringify(archivo, null, 2)}\n`)
  } catch {
    // Sin guardar: funciona igual mientras este abierto
  }
}

// Al abrir: si la clave esta en texto plano, se cifra y se borra del archivo. Si no se puede (sin
// cifrado disponible o archivo de solo lectura), sigue funcionando como antes.
export function protegerClave(): void {
  try {
    const archivo = leer()
    const clave = archivo.db.password
    if (typeof clave !== 'string' || !clave || !safeStorage.isEncryptionAvailable()) return
    archivo.db.passwordCifrada = safeStorage.encryptString(clave).toString('base64')
    delete archivo.db.password
    writeFileSync(rutaConfig(), `${JSON.stringify(archivo, null, 2)}\n`)
  } catch {
    // Se intentara de nuevo la proxima vez que se abra
  }
}
