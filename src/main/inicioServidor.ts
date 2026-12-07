import { app } from 'electron'
import { createSocket, type Socket } from 'dgram'
import { createServer, type Server } from 'https'
import type { IncomingMessage, ServerResponse } from 'http'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { networkInterfaces } from 'os'
import { X509Certificate } from 'crypto'
import { pool, configDb } from './db'
import type { QueryResult } from 'pg'
import { identificarServidor } from './identidadServidor'
import { autoridadInicio, direccionInterna } from './inicioComun'
import { manejar } from './ipcSeguro'
import { esMaestro, exigirAdministrador } from './sesion'
import { anotar, anotarError } from './registroErrores'
import {
  GRUPO_DESCUBRIMIENTO,
  PROTOCOLO_INICIO,
  PUERTO_DESCUBRIMIENTO,
  PUERTO_INICIO,
  type EstadoServidorAutomatico,
  type IngresoAutomatico
} from '../shared/inicioAutomatico'
import type { Sesion } from '../shared/tipos'

let servidor: Server | null = null
let anuncios: Socket | null = null
let preparando = false
let mensaje = 'La conexión automática para PCs nuevas no está activada.'
const intentos = new Map<string, { desde: number; cantidad: number }>()
let enCurso = 0
const rutaEstado = (): string => join(app.getPath('userData'), 'inicio-servidor.json')

function responder(res: ServerResponse, estado: number, datos: unknown): void {
  if (res.destroyed) return
  res.writeHead(estado, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  })
  res.end(JSON.stringify(datos))
}

async function consultar(text: string, values: unknown[]): Promise<QueryResult> {
  const consulta = { text, values, query_timeout: 5000 }
  return pool.query(consulta)
}

async function leerCuerpo(req: IncomingMessage): Promise<IngresoAutomatico> {
  let bytes = 0
  const bloques: Buffer[] = []
  for await (const bloque of req) {
    const datos = Buffer.from(bloque)
    bytes += datos.length
    if (bytes > 4096) throw new Error('Pedido demasiado grande')
    bloques.push(datos)
  }
  const d = JSON.parse(Buffer.concat(bloques).toString('utf8')) as IngresoAutomatico
  if (
    !['usuario', 'tecnico', 'admin'].includes(d.rol) ||
    typeof d.usuario !== 'string' ||
    !d.usuario.trim() ||
    d.usuario.length > 100 ||
    typeof d.clave !== 'string' ||
    !d.clave ||
    Buffer.byteLength(d.clave, 'utf8') > 72
  )
    throw new Error('Ingreso no valido')
  return { rol: d.rol, usuario: d.usuario.trim(), clave: d.clave }
}

async function autenticar(d: IngresoAutomatico): Promise<Sesion | null> {
  if (d.rol === 'usuario') {
    if (!/^\d{10}$/.test(d.usuario)) return null
    const { rows } = await consultar('SELECT * FROM verificar_solicitante($1,$2)', [
      d.usuario,
      d.clave
    ])
    return rows[0]?.id
      ? {
          rol: 'usuario',
          id: rows[0].id,
          nombre: rows[0].nombre,
          cedula: d.usuario,
          claveTemporal: rows[0].clave_temporal === true
        }
      : null
  }
  if (d.rol === 'admin') {
    const { rows } = await consultar(
      'SELECT id,nombre,clave_temporal FROM verificar_administrador($1,$2)',
      [d.usuario, d.clave]
    )
    return rows[0]?.id
      ? {
          rol: 'admin',
          id: rows[0].id,
          nombre: rows[0].nombre,
          usuario: d.usuario.toLowerCase(),
          claveTemporal: rows[0].clave_temporal === true,
          maestro: await esMaestro(rows[0].id)
        }
      : null
  }
  const idElegido = /^id:[1-9]\d{0,9}$/.test(d.usuario) ? Number(d.usuario.slice(3)) : null
  if (idElegido !== null && idElegido > 2_147_483_647) return null
  if (idElegido === null && !/^\d{10}$/.test(d.usuario)) return null
  const tecnico =
    idElegido !== null
      ? await consultar('SELECT id,cedula FROM tecnicos WHERE id=$1 AND activo', [idElegido])
      : await consultar('SELECT id,cedula FROM tecnicos WHERE cedula=$1 AND activo', [d.usuario])
  if (!tecnico.rows[0]) return null
  const { rows } = await consultar('SELECT id,nombre,sin_clave FROM verificar_tecnico($1,$2)', [
    tecnico.rows[0].id,
    d.clave
  ])
  return rows[0]?.id && !rows[0].sin_clave
    ? {
        rol: 'tecnico',
        id: rows[0].id,
        nombre: rows[0].nombre,
        cedula: tecnico.rows[0].cedula ?? undefined
      }
    : null
}

// El ingreso automatico entrega la conexion a la base: una PC bloqueada (072) no la recibe. Aqui la
// consulta la hace el servidor, por eso se pregunta por la IP de la PC que pide entrar.
async function pcBloqueada(ip: string): Promise<boolean> {
  const { rows: base } = await consultar(
    "SELECT to_regprocedure('public.conexion_bloqueada(text,inet)') IS NOT NULL AS control",
    []
  )
  if (!base[0].control) return false
  const { rows } = await consultar('SELECT conexion_bloqueada(NULL, $1::inet) AS bloqueada', [
    ip.replace(/^::ffff:/i, '')
  ])
  return rows[0].bloqueada
}

function admite(ip: string): boolean {
  const ahora = Date.now()
  for (const [clave, v] of intentos) if (ahora - v.desde >= 60_000) intentos.delete(clave)
  if (!intentos.has(ip) && intentos.size >= 1024) return false
  const valor = intentos.get(ip) ?? { desde: ahora, cantidad: 0 }
  valor.cantidad++
  intentos.set(ip, valor)
  return valor.cantidad <= 5 && enCurso < 8
}

// Mensaje con la causa real de la falla, para no mandar a revisar todo
function causaDeLaFalla(err: unknown): string {
  const e = err as NodeJS.ErrnoException
  if (e?.code === 'ENOENT')
    return 'No se pudo activar: faltan los certificados del servidor en C:\\ProgramData\\HelpDesk\\tls (db/servidor/seguridad_servidor.ps1).'
  if (e?.code === 'EACCES' || e?.code === 'EPERM')
    return 'No se pudo activar: este usuario de Windows no puede leer los certificados del servidor.'
  if (e?.code === 'EADDRINUSE')
    return 'No se pudo activar: los puertos 5443 o 5444 están ocupados. ¿Hay otro HelpDesk abierto en esta PC?'
  if (
    e instanceof Error &&
    /computadora principal|cuenta postgres|preparado para otro servidor/.test(e.message)
  )
    return `No se pudo activar. ${e.message}`
  return 'No se pudo activar. TICs debe revisar los certificados, la base y la disponibilidad de los puertos.'
}

async function iniciar(): Promise<void> {
  if (servidor || preparando) return
  preparando = true
  let nuevo: Server | null = null
  let udp: Socket | null = null
  try {
    if (!['127.0.0.1', 'localhost', '::1'].includes(String(configDb.host))) {
      throw new Error('Active esta opción solamente en la computadora principal.')
    }
    if (configDb.user !== 'helpdesk_app')
      throw new Error(
        'Esta PC se conecta a la base con la cuenta postgres. Vuelva a prepararla como Equipo principal con la clave de conexión.'
      )
    const carpeta = join(process.env.ProgramData ?? 'C:\\ProgramData', 'HelpDesk', 'tls')
    const cert = readFileSync(join(carpeta, 'servidor.crt'))
    const key = readFileSync(join(carpeta, 'servidor.key'))
    const autoridad = new X509Certificate(autoridadInicio())
    const certificado = new X509Certificate(cert)
    if (!certificado.verify(autoridad.publicKey) || Date.parse(certificado.validTo) <= Date.now()) {
      throw new Error(
        'Este HelpDesk está preparado para otro servidor. Active esta opción solo en el servidor para el que se hizo el instalador. Las PCs ya configuradas no la necesitan.'
      )
    }
    const id = await identificarServidor(pool)
    nuevo = createServer({ cert, key, minVersion: 'TLSv1.2' }, (req, res) => {
      void (async (): Promise<void> => {
        const ip = req.socket.remoteAddress ?? ''
        if (!direccionInterna(ip) || req.headers.origin || req.headers['sec-fetch-site']) {
          responder(res, 403, { error: 'Acceso no permitido.' })
          return
        }
        if (req.method === 'GET' && req.url === '/helpdesk/v1/info') {
          responder(res, 200, { protocolo: PROTOCOLO_INICIO, id })
          return
        }
        if (req.method === 'GET' && req.url === '/helpdesk/v1/tecnicos') {
          const { rows } = await consultar(
            'SELECT id,nombres FROM tecnicos WHERE activo ORDER BY nombres LIMIT 1001',
            []
          )
          if (rows.length > 1000) {
            responder(res, 503, { error: 'Lista demasiado grande.' })
            return
          }
          responder(res, 200, rows)
          return
        }
        if (
          req.method !== 'POST' ||
          req.url !== '/helpdesk/v1/ingresar' ||
          !String(req.headers['content-type']).startsWith('application/json')
        ) {
          responder(res, 404, { error: 'Pedido no disponible.' })
          return
        }
        if (!admite(ip)) {
          responder(res, 429, { error: 'Espere un minuto antes de volver a ingresar.' })
          return
        }
        enCurso++
        try {
          const datos = await leerCuerpo(req)
          if (await pcBloqueada(ip)) {
            responder(res, 423, { error: 'Esta PC fue bloqueada por TICs.' })
            return
          }
          const sesion = await autenticar(datos)
          if (!sesion) {
            responder(res, 401, { error: 'Cuenta o clave incorrectas, o acceso no habilitado.' })
            return
          }
          const password =
            typeof configDb.password === 'function' ? await configDb.password() : configDb.password
          if (typeof password !== 'string' || !password)
            throw new Error('Falta preparar la conexion limitada')
          // Entrega cifrada solo tras verificar la cuenta; nunca va en anuncios ni instaladores.
          responder(res, 200, {
            sesion,
            conexion: {
              database: configDb.database,
              user: configDb.user,
              port: Number(configDb.port ?? 5432),
              password,
              servidorId: id
            }
          })
          void pool
            .query('SELECT registrar_ingreso($1,$2,$3,$4)', [
              sesion.rol,
              datos.usuario,
              'ENTRADA',
              ip
            ])
            .catch(() => {})
        } finally {
          enCurso--
        }
      })().catch(() => {
        if (!res.headersSent)
          responder(res, 503, { error: 'No se pudo ingresar. Solicite ayuda a TICs.' })
        else res.end()
      })
    })
    nuevo.requestTimeout = 8000
    nuevo.headersTimeout = 5000
    nuevo.timeout = 8000
    nuevo.maxConnections = 32
    await new Promise<void>((resolve, reject) => {
      nuevo!.once('error', reject)
      nuevo!.listen(PUERTO_INICIO, '0.0.0.0', resolve)
    })
    nuevo.on('error', (err) => anotarError('servidor de inicio', err))
    udp = createSocket({ type: 'udp4', reuseAddr: true })
    const limitado = new Map<string, number>()
    udp.on('message', (datos, remoto) => {
      if (datos.length > 512 || !direccionInterna(remoto.address)) return
      const ahora = Date.now()
      for (const [ip, fecha] of limitado) if (ahora - fecha > 5000) limitado.delete(ip)
      if (limitado.size >= 1024 || (limitado.get(remoto.address) ?? 0) > ahora - 1000) return
      try {
        const pedido = JSON.parse(datos.toString()) as { protocolo?: string; nonce?: string }
        if (pedido.protocolo !== PROTOCOLO_INICIO || !/^[a-f0-9]{32}$/.test(pedido.nonce ?? ''))
          return
        limitado.set(remoto.address, ahora)
        udp!.send(
          Buffer.from(
            JSON.stringify({
              protocolo: PROTOCOLO_INICIO,
              nonce: pedido.nonce,
              puerto: PUERTO_INICIO
            })
          ),
          remoto.port,
          remoto.address,
          () => {}
        )
      } catch {
        /* Ignorar trafico ajeno al protocolo. */
      }
    })
    await new Promise<void>((resolve, reject) => {
      udp!.once('error', reject)
      udp!.bind(PUERTO_DESCUBRIMIENTO, '0.0.0.0', resolve)
    })
    udp.on('error', (err) => anotarError('anuncios de inicio', err))
    udp.setMulticastTTL(1)
    for (const interfaz of Object.values(networkInterfaces()).flat()) {
      if (interfaz?.family !== 'IPv4' || interfaz.internal || !direccionInterna(interfaz.address))
        continue
      try {
        udp.addMembership(GRUPO_DESCUBRIMIENTO, interfaz.address)
      } catch {
        /* Otra interfaz puede recibir el anuncio. */
      }
    }
    servidor = nuevo
    anuncios = udp
    mensaje =
      'Las PCs nuevas pueden encontrar HelpDesk e ingresar con su cuenta, sin configurar la conexión.'
    anotar(
      'AVISO',
      'inicio automático',
      'Activado el descubrimiento local y el ingreso cifrado para PCs nuevas.'
    )
  } catch (err) {
    nuevo?.close()
    try {
      udp?.close()
    } catch {
      /* El socket puede no haberse abierto. */
    }
    mensaje = causaDeLaFalla(err)
    anotarError('activar inicio automático', err)
    throw new Error(mensaje)
  } finally {
    preparando = false
  }
}

export function registrarServidorAutomatico(): void {
  const estado = (): EstadoServidorAutomatico => ({ activo: servidor !== null, mensaje })
  manejar('inicio-servidor:estado', () => {
    exigirAdministrador()
    return estado()
  })
  manejar('inicio-servidor:activar', async () => {
    exigirAdministrador()
    await iniciar()
    writeFileSync(rutaEstado(), JSON.stringify({ activo: true }) + '\n')
    return estado()
  })
  manejar('inicio-servidor:desactivar', async () => {
    exigirAdministrador()
    if (preparando) throw new Error('Espere a que termine la activación.')
    writeFileSync(rutaEstado(), JSON.stringify({ activo: false }) + '\n')
    anuncios?.close()
    anuncios = null
    const anterior = servidor
    servidor = null
    if (anterior) await new Promise<void>((resolve) => anterior.close(() => resolve()))
    mensaje =
      'Conexión automática desactivada para PCs nuevas. Las PCs preparadas conservan su conexión habitual.'
    return estado()
  })
  if (existsSync(rutaEstado())) {
    try {
      if (JSON.parse(readFileSync(rutaEstado(), 'utf8')).activo === true)
        void iniciar().catch(() => {})
    } catch {
      /* Solo el administrador vuelve a activar una configuracion danada. */
    }
  }
  app.once('before-quit', () => {
    servidor?.close()
    anuncios?.close()
  })
}
