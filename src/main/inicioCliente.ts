import { app, safeStorage } from 'electron'
import { createSocket } from 'dgram'
import { request } from 'https'
import { randomBytes, createHash, randomUUID } from 'crypto'
import { networkInterfaces } from 'os'
import { dirname, join } from 'path'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { Client } from 'pg'
import { autoridadInicio, direccionInterna } from './inicioComun'
import { pcsConLaBase } from './buscarServidor'
import { direccionesARevisar } from '../shared/buscarServidor'
import { manejar } from './ipcSeguro'
import { problemaConfig, rutaConfig } from './configuracion'
import { identificarServidor } from './identidadServidor'
import { anotarError } from './registroErrores'
import {
  GRUPO_DESCUBRIMIENTO,
  PROTOCOLO_INICIO,
  PUERTO_DESCUBRIMIENTO,
  PUERTO_INICIO,
  type AnuncioInicio,
  type EstadoInicio,
  type IngresoAutomatico
} from '../shared/inicioAutomatico'
import type { Sesion, Tecnico } from '../shared/tipos'

interface ServidorInicio {
  host: string
  id: string
}
interface ConexionRecibida {
  database: string
  user: string
  password: string
  port: number
  servidorId: string
}
let encontrado: ServidorInicio | null = null
let buscando = false
let entrando = false
let proxima = 0
let mensaje = 'Buscando HelpDesk en la red de la oficina…'

function consultar(
  host: string,
  ruta: string,
  ca: string,
  datos?: IngresoAutomatico
): Promise<unknown> {
  if (!direccionInterna(host)) return Promise.reject(new Error('Servidor fuera de la red interna.'))
  return new Promise((resolve, reject) => {
    const cuerpo = datos ? Buffer.from(JSON.stringify(datos)) : null
    const req = request(
      {
        hostname: host,
        port: PUERTO_INICIO,
        path: ruta,
        method: cuerpo ? 'POST' : 'GET',
        ca,
        rejectUnauthorized: true,
        checkServerIdentity: () => undefined,
        minVersion: 'TLSv1.2',
        agent: false,
        headers: cuerpo
          ? { 'Content-Type': 'application/json', 'Content-Length': cuerpo.length }
          : {}
      },
      (res) => {
        let bytes = 0
        const bloques: Buffer[] = []
        res.on('data', (b: Buffer) => {
          bytes += b.length
          if (bytes > (ruta.endsWith('/tecnicos') ? 262_144 : 32_768)) {
            req.destroy(new Error('Respuesta no válida.'))
            return
          }
          bloques.push(b)
        })
        res.on('error', reject)
        res.on('end', () => {
          try {
            const resultado = JSON.parse(Buffer.concat(bloques).toString('utf8'))
            if (res.statusCode !== 200) {
              reject(
                Object.assign(
                  new Error(
                    res.statusCode === 401
                      ? 'Cuenta o clave incorrectas, o acceso no habilitado.'
                      : res.statusCode === 429
                        ? 'Espere un minuto antes de volver a ingresar.'
                        : res.statusCode === 423
                          ? 'Esta PC fue bloqueada por TICs. Comuníquese con TICs para volver a entrar.'
                          : 'No se pudo ingresar. Solicite ayuda a TICs.'
                  ),
                  {
                    code: [401, 423, 429].includes(res.statusCode ?? 0)
                      ? 'HD_CUENTA'
                      : 'HD_SERVIDOR'
                  }
                )
              )
            } else resolve(resultado)
          } catch {
            reject(new Error('No se pudo leer la respuesta del HelpDesk.'))
          }
        })
      }
    )
    // Limite total, incluso si el servidor mantiene una respuesta parcial abierta.
    const limite = setTimeout(
      () => req.destroy(new Error('No se pudo comunicar con HelpDesk. Intente nuevamente.')),
      cuerpo ? 10_000 : 3500
    )
    req.once('close', () => clearTimeout(limite))
    req.once('error', reject)
    req.end(cuerpo)
  })
}

async function anunciar(): Promise<string[]> {
  return new Promise((resolve) => {
    const udp = createSocket('udp4')
    const hosts = new Set<string>()
    const nonce = randomBytes(16).toString('hex')
    let terminado = false
    const cerrar = (): void => {
      if (terminado) return
      terminado = true
      clearTimeout(limite)
      try {
        udp.close()
      } catch {
        /* Puede no haberse abierto. */
      }
      resolve([...hosts])
    }
    const limite = setTimeout(cerrar, 1800)
    udp.on('error', cerrar)
    udp.on('message', (b, remoto) => {
      if (b.length > 512 || !direccionInterna(remoto.address) || hosts.size >= 32) return
      try {
        const m = JSON.parse(b.toString()) as AnuncioInicio
        if (m.protocolo === PROTOCOLO_INICIO && m.nonce === nonce && m.puerto === PUERTO_INICIO)
          hosts.add(remoto.address)
      } catch {
        /* Los anuncios ajenos no se utilizan. */
      }
    })
    udp.bind(0, '0.0.0.0', () => {
      if (terminado) return
      udp.setMulticastTTL(1)
      const pedido = Buffer.from(JSON.stringify({ protocolo: PROTOCOLO_INICIO, nonce }))
      udp.send(pedido, PUERTO_DESCUBRIMIENTO, '127.0.0.1', () => {})
      for (const interfaz of Object.values(networkInterfaces()).flat()) {
        if (interfaz?.family !== 'IPv4' || interfaz.internal || !direccionInterna(interfaz.address))
          continue
        try {
          udp.setMulticastInterface(interfaz.address)
          udp.send(pedido, PUERTO_DESCUBRIMIENTO, GRUPO_DESCUBRIMIENTO, () => {})
        } catch {
          /* Se conserva el metodo alternativo por la red local. */
        }
      }
    })
  })
}

async function candidatos(ca: string, hosts: string[], limite: number): Promise<ServidorInicio[]> {
  const validos = new Map<string, ServidorInicio>()
  for (const host of hosts) {
    if (Date.now() >= limite) throw new Error('La búsqueda tardó demasiado. Se volverá a intentar.')
    try {
      const info = (await consultar(host, '/helpdesk/v1/info', ca)) as {
        protocolo?: string
        id?: string
      }
      if (info.protocolo === PROTOCOLO_INICIO && /^[a-f0-9-]{36}$/i.test(info.id ?? '')) {
        // El mismo servidor puede responder por loopback y por una direccion de red.
        if (!validos.has(info.id!)) validos.set(info.id!, { host, id: info.id! })
      }
    } catch {
      /* Una respuesta de red no establece confianza por si sola. */
    }
    if (validos.size > 1) return [...validos.values()]
  }
  return [...validos.values()]
}

async function buscar(): Promise<void> {
  if (buscando || entrando || encontrado || Date.now() < proxima) return
  buscando = true
  proxima = Date.now() + 30_000
  try {
    const ca = autoridadInicio()
    const limite = Date.now() + 30_000
    let validos = await candidatos(ca, await anunciar(), limite)
    if (validos.length === 0) {
      const redes = Object.values(networkInterfaces())
        .flat()
        .filter((r): r is NonNullable<typeof r> => !!r)
        .map((r) => ({
          address: r.address,
          family: String(r.family),
          netmask: r.netmask,
          internal: r.internal
        }))
      const lista = ['127.0.0.1', ...direccionesARevisar(redes).filter(direccionInterna)]
      if (lista.length > 512)
        throw new Error('TICs debe revisar la conexión entre las redes de la oficina.')
      const abiertos: string[] = []
      for (let i = 0; i < lista.length; i += 16) {
        if (Date.now() > limite)
          throw new Error('La búsqueda tardó demasiado. Se volverá a intentar.')
        abiertos.push(...(await pcsConLaBase(lista.slice(i, i + 16), PUERTO_INICIO)))
        if (abiertos.length > 16) throw new Error('TICs debe revisar los servidores encontrados.')
      }
      validos = await candidatos(ca, abiertos, limite)
    }
    if (validos.length !== 1) {
      mensaje =
        validos.length > 1
          ? 'Se encontró más de un HelpDesk. Solicite ayuda a TICs.'
          : 'No se encontró HelpDesk todavía. Se volverá a intentar automáticamente.'
      return
    }
    encontrado = validos[0]
    mensaje = 'Conexión encontrada. Ingrese con su cuenta habitual.'
  } catch (err) {
    mensaje =
      'No se pudo encontrar HelpDesk. Se volverá a intentar; si continúa, solicite ayuda a TICs.'
    anotarError('descubrimiento automático', err)
  } finally {
    buscando = false
  }
}

async function preparar(servidor: ServidorInicio, datos: IngresoAutomatico): Promise<Sesion> {
  const ca = autoridadInicio()
  const r = (await consultar(servidor.host, '/helpdesk/v1/ingresar', ca, datos)) as {
    sesion: Sesion
    conexion: ConexionRecibida
  }
  const s = r?.sesion
  const c = r?.conexion
  if (
    !s ||
    s.rol !== datos.rol ||
    !Number.isInteger(s.id) ||
    s.id <= 0 ||
    typeof s.nombre !== 'string' ||
    s.nombre.length > 500 ||
    !c ||
    c.user !== 'helpdesk_app' ||
    c.servidorId !== servidor.id ||
    typeof c.database !== 'string' ||
    !/^[a-zA-Z0-9_]{1,63}$/.test(c.database) ||
    typeof c.password !== 'string' ||
    !c.password ||
    c.password.length > 1000 ||
    !Number.isInteger(c.port) ||
    c.port < 1 ||
    c.port > 65535 ||
    (s.rol === 'usuario' && s.cedula !== datos.usuario)
  )
    throw new Error('La respuesta del servidor no es válida.')
  if (!safeStorage.isEncryptionAvailable())
    throw new Error('TICs debe revisar la protección de esta PC.')
  const cliente = new Client({
    host: servidor.host,
    ...c,
    connectionTimeoutMillis: 5000,
    query_timeout: 5000,
    ssl: { ca, rejectUnauthorized: true, checkServerIdentity: () => undefined }
  })
  cliente.on('error', () => {})
  try {
    await cliente.connect()
    if ((await identificarServidor(cliente)) !== servidor.id)
      throw new Error('El servidor ha cambiado. Solicite ayuda a TICs.')
  } finally {
    await cliente.end().catch(() => {})
  }
  const ruta = rutaConfig()
  mkdirSync(dirname(ruta), { recursive: true })
  const archivoCa = `conexion-${createHash('sha256').update(ca).digest('hex').slice(0, 16)}.crt`
  const rutaCa = join(dirname(ruta), archivoCa)
  if (existsSync(rutaCa) && readFileSync(rutaCa, 'utf8') !== ca)
    throw new Error('TICs debe revisar el certificado local.')
  if (!existsSync(rutaCa)) writeFileSync(rutaCa, ca, { flag: 'wx' })
  const protegida = safeStorage.encryptString(c.password).toString('base64')
  const temporal = `${ruta}.nuevo-${randomUUID()}`
  writeFileSync(
    temporal,
    JSON.stringify(
      {
        db: {
          host: servidor.host,
          database: c.database,
          user: c.user,
          port: c.port,
          servidorId: c.servidorId,
          passwordCifrada: protegida,
          ssl: { ca: archivoCa }
        }
      },
      null,
      2
    ) + '\n',
    { flag: 'wx' }
  )
  if (existsSync(ruta)) renameSync(ruta, `${ruta}.anterior-${Date.now()}`)
  renameSync(temporal, ruta)
  return {
    rol: s.rol,
    id: s.id,
    nombre: s.nombre,
    usuario: s.usuario,
    cedula: s.cedula,
    claveTemporal: s.claveTemporal === true
  }
}

export function registrarInicioAutomatico(activar: (sesion: Sesion) => Promise<void>): void {
  manejar('inicio:tecnicos', async (): Promise<Tecnico[]> => {
    if (!problemaConfig() || !encontrado) throw new Error('Espere a que se encuentre HelpDesk.')
    const lista = await consultar(encontrado.host, '/helpdesk/v1/tecnicos', autoridadInicio())
    if (
      !Array.isArray(lista) ||
      lista.length > 1000 ||
      lista.some(
        (t) =>
          !Number.isInteger(t?.id) ||
          t.id <= 0 ||
          typeof t.nombres !== 'string' ||
          t.nombres.length > 500
      )
    )
      throw new Error('No se pudo cargar la lista de técnicos.')
    return lista.map((t) => ({ id: t.id, nombres: t.nombres }))
  })
  manejar('inicio:estado', (): EstadoInicio => {
    if (!problemaConfig())
      return { buscando: false, disponible: false, mensaje: 'Esta PC ya está preparada.' }
    void buscar()
    return { buscando, disponible: encontrado !== null, mensaje }
  })
  manejar('inicio:entrar', async (_e, entrada: unknown): Promise<Sesion> => {
    if (!problemaConfig() || entrando || !encontrado)
      throw new Error('Espere a que se encuentre HelpDesk.')
    const d = entrada as IngresoAutomatico
    if (
      !d ||
      !['usuario', 'tecnico', 'admin'].includes(d.rol) ||
      typeof d.usuario !== 'string' ||
      !d.usuario.trim() ||
      d.usuario.length > 100 ||
      typeof d.clave !== 'string' ||
      !d.clave ||
      Buffer.byteLength(d.clave, 'utf8') > 72
    )
      throw new Error('Escriba su cuenta y su clave.')
    entrando = true
    try {
      const s = await preparar(encontrado, { ...d, usuario: d.usuario.trim() })
      await activar(s)
      return s
    } catch (err) {
      if ((err as { code?: string })?.code !== 'HD_CUENTA') {
        encontrado = null
        proxima = Date.now() + 5000
      }
      throw err
    } finally {
      entrando = false
    }
  })
  app.once('before-quit', () => {
    proxima = Number.POSITIVE_INFINITY
  })
}
