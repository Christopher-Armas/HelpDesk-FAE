import { app, clipboard } from 'electron'
import { createHash } from 'crypto'
import { hostname, networkInterfaces } from 'os'
import { configDb, pool } from './db'
import { manejar } from './ipcSeguro'
import { exigirAdministrador, obtenerSesion } from './sesion'
import type { PanelConexiones } from '../shared/conexiones'

let enviando = false
let presenciaHabilitada = false
const limiteConsulta = { query_timeout: 5000 }

function idDeEstaPc(): string {
  return createHash('sha256')
    .update(hostname())
    .update('\0')
    .update(app.getPath('userData'))
    .digest('hex')
}

// Direcciones IPv4 de red privada de esta PC, las que usan las demas para llegar al servidor
function direccionesDeRed(): string[] {
  return Object.values(networkInterfaces())
    .flat()
    .filter((r) => r && r.family === 'IPv4' && !r.internal)
    .map((r) => r!.address)
    .filter((ip) => /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(ip))
}

async function enviarPresencia(): Promise<void> {
  if (enviando) return
  enviando = true
  try {
    if (!presenciaHabilitada) {
      const { rows } = await pool.query({
        text: "SELECT to_regprocedure('public.registrar_presencia(text,text,text,text,text)') IS NOT NULL AS disponible",
        ...limiteConsulta
      })
      presenciaHabilitada = rows[0].disponible
      if (!presenciaHabilitada) return
    }
    const sesion = obtenerSesion()
    const id = createHash('sha256')
      .update(hostname())
      .update('\0')
      .update(app.getPath('userData'))
      .digest('hex')
    await pool.query({
      text: 'SELECT registrar_presencia($1, $2, $3, $4, $5)',
      values: [id, hostname(), sesion?.nombre ?? '', sesion?.rol ?? '', app.getVersion()],
      ...limiteConsulta
    })
  } catch (err) {
    presenciaHabilitada = false
    throw err
  } finally {
    enviando = false
  }
}

export function iniciarPresencia(): void {
  // La falta de la migracion o de red no debe impedir usar las funciones existentes.
  const enviar = (): void => {
    void enviarPresencia().catch(() => {})
  }
  enviar()
  const reloj = setInterval(enviar, 60000)
  app.once('will-quit', () => clearInterval(reloj))
  const consultar = async (): Promise<PanelConexiones> => {
    exigirAdministrador()
    await enviarPresencia().catch(() => {})
    const { rows: estado } = await pool.query({
      text: "SELECT current_setting('server_version') AS version, clock_timestamp() AS fecha, to_regprocedure('public.listar_conexiones()') IS NOT NULL AS habilitado",
      ...limiteConsulta
    })
    const base: PanelConexiones = {
      habilitado: estado[0].habilitado,
      servidor: String(configDb.host ?? ''),
      esServidor: ['127.0.0.1', 'localhost', '::1'].includes(String(configDb.host ?? '')),
      direccionesServidor: [],
      estaPc: idDeEstaPc(),
      postgres: estado[0].version,
      consultadoEn: estado[0].fecha.toISOString(),
      pcs: []
    }
    if (base.esServidor) base.direccionesServidor = direccionesDeRed()
    exigirAdministrador()
    if (!base.habilitado) return base
    const { rows } = await pool.query({
      text: 'SELECT * FROM listar_conexiones()',
      ...limiteConsulta
    })
    exigirAdministrador()
    return {
      ...base,
      pcs: rows.map((p) => ({
        id: p.cliente_id,
        nombre: p.nombre,
        ip: p.ip,
        usuario: p.usuario,
        rol: p.rol,
        version: p.version,
        ultimoContacto: p.ultimo_contacto.toISOString(),
        conectada: p.conectada
      }))
    }
  }
  manejar('conexiones:listar', consultar)
  manejar('conexiones:copiar', async (): Promise<void> => {
    const datos = await consultar()
    exigirAdministrador()
    clipboard.writeText(
      [
        'Diagnostico de conexiones HelpDesk',
        `Servidor: ${datos.esServidor ? `esta PC (${datos.direccionesServidor.join(', ') || datos.servidor})` : datos.servidor} - PostgreSQL ${datos.postgres}`,
        `Fecha: ${datos.consultadoEn}`,
        `Registro de PCs: ${datos.habilitado ? 'Habilitado' : 'Pendiente'}`,
        ...datos.pcs.map(
          (p) =>
            `${p.nombre} | ${p.ip} | ${p.usuario || 'Sin sesion'} | ${p.rol} | ${p.version} | ${p.conectada ? 'Conectada' : 'Sin contacto'} | ${p.ultimoContacto}`
        )
      ].join('\n')
    )
  })
}
