import { app, safeStorage } from 'electron'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { PoolConfig } from 'pg'

// config.json (no se sube a git):
// - "db": la conexión de la app, con el usuario limitado helpdesk_app.
// - "admin" (solo en la PC servidor y en las de desarrollo): postgres, para las migraciones, los
//   respaldos y los scripts de db/. La app nunca lo usa.
// La clave de "db" se guarda cifrada en "passwordCifrada" con safeStorage de Electron (en Windows, la
// protección de datos del usuario, DPAPI): copiada a otra PC u otro usuario no sirve. Si config.json
// trae la clave en "password", la app la cifra sola al abrir y la borra del archivo.

interface ConexionGuardada extends PoolConfig {
  passwordCifrada?: string
}
interface ArchivoConfig {
  db: ConexionGuardada
  admin?: PoolConfig
}

const ruta = join(app.getAppPath(), 'config.json')

function leer(): ArchivoConfig {
  return JSON.parse(readFileSync(ruta, 'utf-8')) as ArchivoConfig
}

// Datos para conectarse. La clave cifrada se descifra recién al conectar (pg acepta la clave como
// función), cuando Electron ya está listo.
export function datosConexion(): PoolConfig {
  const { passwordCifrada, ...conexion } = leer().db
  if (!passwordCifrada) return conexion
  let clave: string | null = null
  return {
    ...conexion,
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
