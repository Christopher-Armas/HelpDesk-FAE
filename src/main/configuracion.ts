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
  servidorId?: string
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

function leer(ruta = rutaConfig()): ArchivoConfig {
  return JSON.parse(readFileSync(ruta, 'utf-8')) as ArchivoConfig
}

// Si config.json falta o esta danado, la app no se cae al cargar: lo anota aqui y al abrir lo
// explica con una ventana (index.ts). Antes se cerraba sin decir nada.
let problema: string | null = null
export const problemaConfig = (): string | null => problema

// Cifrado de la conexion. Solo se acepta un servidor con un certificado firmado por la autoridad
// propia del HelpDesk (la de "ca"), asi nadie en la red puede hacerse pasar por el servidor. No se
// revisa el nombre ni la IP del certificado porque la IP del servidor puede cambiar (se corrige en
// config.json; la busqueda automatica conserva esta misma CA); basta con que lo haya firmado esa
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

// Al reparar o preparar, reutilizar la CA local de confianza; nunca descargar una de la red.
export function certificadoParaPreparacion():
  { guardado: { ca: string }; conexion: ConnectionOptions } | undefined {
  let ssl: ConexionGuardada['ssl']
  try {
    ssl = leer().db?.ssl
  } catch {
    // Una configuracion ausente o danada se puede preparar usando la CA local.
  }
  if (!ssl?.ca && existsSync(join(dirname(rutaConfig()), 'servidor-ca.crt'))) {
    ssl = { ca: 'servidor-ca.crt' }
  }
  const conexion = datosTls(ssl)
  return ssl && conexion ? { guardado: ssl, conexion } : undefined
}

// Datos para conectarse. La clave cifrada se descifra recien al conectar (pg acepta la clave como
// funcion), cuando Electron ya esta listo.
export function datosConexion(): PoolConfig {
  const ruta = rutaConfig()
  let db: ConexionGuardada
  try {
    const archivo = leer(ruta)
    if (!archivo?.db?.host) throw new Error('sin "db"')
    db = archivo.db
  } catch (err) {
    problema = !existsSync(rutaConfig())
      ? 'No se encontró el archivo de configuración (config.json).'
      : `El archivo de configuración (config.json) está dañado o incompleto (${err instanceof Error ? err.message : err}).`
    return {}
  }
  const { passwordCifrada, ssl, ...conexion } = db
  delete conexion.servidorId
  let tls: ConnectionOptions | undefined
  try {
    tls = datosTls(ssl)
  } catch {
    problema = `No se encontró el certificado del servidor (${ssl?.ca}) junto a config.json.`
    return {}
  }
  problema = null
  const base: PoolConfig = tls ? { ...conexion, ssl: tls } : conexion
  if (!passwordCifrada && typeof db.password !== 'string') return base
  let ultimoCifrado: string | undefined
  let clave: string | null = null
  return {
    ...base,
    password: (): string => {
      let actual: ConexionGuardada
      try {
        actual = leer(ruta).db
      } catch {
        throw new Error('No se pudo leer la conexión guardada. Cierre y vuelva a abrir HelpDesk.')
      }
      // Solo renovar la clave de esta misma conexion. Los cambios de IP con la misma CA
      // los administra conexion.ts; cambiar de base o de autoridad requiere volver a abrir.
      if (
        !actual ||
        actual.user !== db.user ||
        actual.database !== db.database ||
        Number(actual.port ?? 5432) !== Number(db.port ?? 5432) ||
        actual.ssl?.ca !== db.ssl?.ca ||
        (actual.host !== db.host && !db.ssl?.ca) ||
        (db.servidorId && actual.servidorId !== db.servidorId)
      ) {
        throw new Error('Se cambió la conexión guardada. Cierre y vuelva a abrir HelpDesk.')
      }
      if (!actual.passwordCifrada) {
        if (typeof actual.password === 'string' && actual.password) return actual.password
        throw new Error('Falta preparar la conexión de esta PC. Solicite ayuda a TICs.')
      }
      if (clave === null || ultimoCifrado !== actual.passwordCifrada) {
        try {
          clave = safeStorage.decryptString(Buffer.from(actual.passwordCifrada, 'base64'))
          ultimoCifrado = actual.passwordCifrada
        } catch {
          throw new Error(
            'No se pudo abrir la conexión guardada en esta PC. Solicite ayuda a TICs.'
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

export function identidadServidorGuardada(): string | undefined {
  try {
    return leer().db.servidorId
  } catch {
    return undefined
  }
}

// Se recuerda el servidor que preparo TICs para no cambiar a otra base al buscar.
export function guardarIdentidadServidor(id: string): void {
  const archivo = leer()
  archivo.db.servidorId = id
  writeFileSync(rutaConfig(), `${JSON.stringify(archivo, null, 2)}\n`)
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
