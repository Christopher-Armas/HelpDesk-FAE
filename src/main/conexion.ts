import { app, BrowserWindow } from 'electron'
import type { PoolConfig } from 'pg'
import { configDb, pool } from './db'
import {
  guardarHostServidor,
  guardarIdentidadServidor,
  identidadServidorGuardada
} from './configuracion'
import { buscarServidor } from './buscarServidor'
import { identificarServidor } from './identidadServidor'
import { manejar } from './ipcSeguro'
import { anotar, anotarError } from './registroErrores'
import { MIGRACION_NECESARIA, type EstadoBase } from '../shared/versionBase'

// La base del servidor tiene lo que esta version necesita (2026-12-10): si falta la ultima migracion,
// la pantalla avisa al entrar. El numero solo sale si el usuario de la app puede leer migraciones.
async function estadoBase(): Promise<EstadoBase> {
  const { rows } = await pool.query<{ esta: boolean }>(
    'SELECT to_regprocedure($1) IS NOT NULL AS esta',
    [MIGRACION_NECESARIA.funcion]
  )
  let ultima: number | null = null
  try {
    const r = await pool.query<{ n: number | null }>(
      "SELECT max(substring(version from '^[0-9]+')::int) AS n FROM migraciones"
    )
    ultima = r.rows[0]?.n ?? null
  } catch {
    // Sin permiso para leerla (base anterior a la 085): basta con saber si falta la funcion
  }
  return { alDia: rows[0].esta, necesita: MIGRACION_NECESARIA.numero, ultima }
}

const REVISAR_MS = 10_000
const FALLAS_PARA_BUSCAR = 3
const ENTRE_BUSQUEDAS_MS = 2 * 60_000
const MAX_ENTRE_BUSQUEDAS_MS = 10 * 60_000
let conectado = true
let fallasSeguidas = 0
let siguienteBusqueda = 0
let esperaBusqueda = ENTRE_BUSQUEDAS_MS
let buscando = false
let iniciado = false
let detenido = false
let revision: NodeJS.Timeout | null = null
let servidorId = identidadServidorGuardada()
let ultimoDiagnostico = ''

// El codigo del error orienta a TICs sin atribuir a la red errores propios del programa.
function diagnosticar(err: unknown): { tipo: string; detalle: string; buscar: boolean } {
  const { code = '', message = '' } = (err ?? {}) as { code?: string; message?: string }
  if (/^(28P01|28000|42501)$/.test(code)) {
    return {
      tipo: 'acceso',
      detalle: 'El servidor responde, pero rechaza el acceso. Revisar la cuenta y los permisos.',
      buscar: false
    }
  }
  if (/CERT|TLS|SSL|SELF_SIGNED|UNABLE_TO_VERIFY/i.test(code + ' ' + message)) {
    return {
      tipo: 'certificado',
      detalle:
        'No se pudo verificar la seguridad del servidor. Revisar su certificado; no se desactiva el cifrado.',
      buscar: false
    }
  }
  if (/^(HD_SERVIDOR_|42P01|42703|3D000)/.test(code)) {
    return {
      tipo: 'base',
      detalle:
        'La base no corresponde al HelpDesk esperado o esta incompleta. No se cambia a otra base.',
      buscar: false
    }
  }
  if (/^(53300|57P03)$/.test(code)) {
    return {
      tipo: 'ocupado',
      detalle: 'El servidor responde, pero no puede aceptar conexiones por ahora.',
      buscar: false
    }
  }
  const red =
    /^(ECONNREFUSED|ECONNRESET|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH|ENETDOWN|ENOTFOUND|EAI_AGAIN|EPIPE|57P01|57P02|08)/.test(
      code
    ) || /connection (?:terminated|timeout)|timeout expired/i.test(message)
  return red
    ? {
        tipo: 'comunicacion',
        detalle:
          'No se pudo comunicar con el servidor. Puede ser la red, el servicio apagado o un bloqueo de acceso; no se puede distinguir solo desde esta PC.',
        buscar: true
      }
    : {
        tipo: 'revision',
        detalle:
          'La comprobacion no se completo. TICs debe revisar el registro; no se supone que sea una caida de red.',
        buscar: false
      }
}

async function buscarSiCambioDeIp(): Promise<void> {
  const host = String(configDb.host ?? '')
  if (detenido || buscando || !host || ['127.0.0.1', 'localhost', '::1'].includes(host)) return
  if (fallasSeguidas < FALLAS_PARA_BUSCAR || Date.now() < siguienteBusqueda) return
  buscando = true
  siguienteBusqueda = Date.now() + esperaBusqueda
  esperaBusqueda = Math.min(esperaBusqueda * 2, MAX_ENTRE_BUSQUEDAS_MS)
  try {
    const nueva = await buscarServidor(
      {
        database: String(configDb.database),
        user: String(configDb.user),
        password: configDb.password as string | (() => string | Promise<string>),
        port: Number(configDb.port ?? 5432),
        ssl: configDb.ssl,
        servidorId
      },
      [host]
    )
    // Una revision puede haberse recuperado mientras terminaba la busqueda.
    if (detenido || conectado || !nueva || nueva === host) return
    configDb.host = nueva
    ;(pool as unknown as { options: PoolConfig }).options.host = nueva
    guardarHostServidor(nueva)
    anotar('AVISO', 'conexión', 'Se encontro el mismo servidor en otra direccion de la red.')
  } catch (err) {
    anotarError('búsqueda de servidor', err)
  } finally {
    buscando = false
  }
}

export const estaConectado = (): boolean => conectado

export function vigilarConexion(): void {
  if (iniciado) return
  iniciado = true
  manejar('conexion:estado', (): boolean => conectado)
  manejar('base:estado', (): Promise<EstadoBase> => estadoBase())
  app.once('before-quit', () => {
    detenido = true
    if (revision) clearTimeout(revision)
  })

  const revisar = async (): Promise<void> => {
    let ahora = false
    let puedeBuscar = false
    try {
      const id = await identificarServidor(pool)
      if (servidorId && servidorId !== id) {
        throw Object.assign(new Error('El servidor no es el que preparo TICs.'), {
          code: 'HD_SERVIDOR_DISTINTO'
        })
      }
      if (!servidorId) {
        servidorId = id
        try {
          guardarIdentidadServidor(id)
        } catch {
          anotar(
            'AVISO',
            'conexión',
            'No se pudo guardar la identidad del servidor en esta PC. Se conserva durante esta sesion.'
          )
        }
      }
      ahora = true
      ultimoDiagnostico = ''
      esperaBusqueda = ENTRE_BUSQUEDAS_MS
      siguienteBusqueda = 0
    } catch (err) {
      const diagnostico = diagnosticar(err)
      puedeBuscar = diagnostico.buscar
      if (ultimoDiagnostico !== diagnostico.tipo) {
        ultimoDiagnostico = diagnostico.tipo
        anotar('AVISO', 'conexión', diagnostico.detalle)
        anotarError('diagnóstico de conexión', err)
      }
    }
    fallasSeguidas = puedeBuscar ? fallasSeguidas + 1 : 0
    if (detenido) return
    if (ahora !== conectado) {
      conectado = ahora
      for (const ventana of BrowserWindow.getAllWindows()) {
        ventana.webContents.send('conexion:cambio', conectado)
        if (conectado) ventana.webContents.send('tickets:cambio', null)
      }
      if (conectado) anotar('AVISO', 'conexión', 'Volvio la conexion con el servidor del HelpDesk.')
    }
    if (puedeBuscar) void buscarSiCambioDeIp()
  }

  // Se programa despues de terminar: no se acumulan revisiones si la red esta lenta.
  const ciclo = async (): Promise<void> => {
    try {
      await revisar()
    } catch (err) {
      anotarError('vigilar conexión', err)
    } finally {
      if (!detenido) revision = setTimeout(() => void ciclo(), REVISAR_MS + Math.random() * 1500)
    }
  }
  void ciclo()
}
