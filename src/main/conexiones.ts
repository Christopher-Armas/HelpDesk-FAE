import { app, BrowserWindow, clipboard } from 'electron'
import { hostname, networkInterfaces } from 'os'
import { configDb, pool } from './db'
import { idDeEstaPc } from './identidadPc'
import { manejar } from './ipcSeguro'
import { cerrarSesionRemota, exigirAdministrador, exigirMaestro, obtenerSesion } from './sesion'
import type { CierreRemoto, PanelConexiones } from '../shared/conexiones'

let enviando = false
let presenciaHabilitada = false
// La base tiene la 072: esta PC pregunta si fue bloqueada o si debe cerrar la sesion
let controlHabilitado = false
const limiteConsulta = { query_timeout: 5000 }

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
    if (!presenciaHabilitada || !controlHabilitado) {
      const { rows } = await pool.query({
        text: "SELECT to_regprocedure('public.registrar_presencia(text,text,text,text,text)') IS NOT NULL AS disponible, to_regprocedure('public.orden_para_pc(text,text)') IS NOT NULL AS control",
        ...limiteConsulta
      })
      presenciaHabilitada = rows[0].disponible
      controlHabilitado = rows[0].control
      if (!presenciaHabilitada) return
    }
    const sesion = obtenerSesion()
    const id = idDeEstaPc()
    await pool.query({
      text: 'SELECT registrar_presencia($1, $2, $3, $4, $5)',
      values: [id, hostname(), sesion?.nombre ?? '', sesion?.rol ?? '', app.getVersion()],
      ...limiteConsulta
    })
    if (!controlHabilitado) return
    const { rows } = await pool.query<{ orden: CierreRemoto | '' }>({
      text: 'SELECT orden_para_pc($1, $2) AS orden',
      values: [id, sesion?.nombre ?? ''],
      ...limiteConsulta
    })
    const orden = rows[0].orden
    if (orden && sesion && cerrarSesionRemota(sesion)) {
      for (const ventana of BrowserWindow.getAllWindows())
        ventana.webContents.send('sesion:cerrada', orden)
    }
  } catch (err) {
    presenciaHabilitada = false
    controlHabilitado = false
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
      text: "SELECT current_setting('server_version') AS version, clock_timestamp() AS fecha, to_regprocedure('public.listar_conexiones()') IS NOT NULL AS habilitado, to_regprocedure('public.listar_pcs()') IS NOT NULL AS control, to_regprocedure('public.eliminar_pc(text,integer)') IS NOT NULL AS eliminar",
      ...limiteConsulta
    })
    const base: PanelConexiones = {
      habilitado: estado[0].habilitado,
      control: estado[0].control,
      eliminar: estado[0].eliminar,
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
      text: base.control ? 'SELECT * FROM listar_pcs()' : 'SELECT * FROM listar_conexiones()',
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
        conectada: p.conectada,
        esServidor: p.es_servidor === true,
        admiteControl: p.admite_control === true,
        cerrando: p.cerrando === true,
        bloqueo: p.bloqueo_en
          ? { motivo: p.bloqueo_motivo, por: p.bloqueo_por, en: p.bloqueo_en.toISOString() }
          : null
      }))
    }
  }
  manejar('conexiones:listar', consultar)

  // Control de las PCs (072), solo el administrador maestro. La base vuelve a revisarlo y no deja tocar
  // el servidor ni esta PC. Devuelven el nombre de la PC para el registro de actividad.
  const idPc = (valor: unknown): string => {
    const id = String(valor ?? '')
    if (!/^[0-9a-f]{64}$/.test(id)) throw new Error('Elija una PC de la lista.')
    return id
  }
  manejar('conexiones:bloquear', async (_e, pc: unknown, motivo: unknown): Promise<string> => {
    await exigirMaestro()
    const { rows } = await pool.query<{ nombre: string }>(
      'SELECT bloquear_pc($1, $2, $3, $4) AS nombre',
      [idPc(pc), obtenerSesion()?.id, String(motivo ?? '').slice(0, 300), idDeEstaPc()]
    )
    return rows[0].nombre
  })
  manejar('conexiones:permitir', async (_e, pc: unknown): Promise<string> => {
    await exigirMaestro()
    const { rows } = await pool.query<{ nombre: string }>('SELECT permitir_pc($1, $2) AS nombre', [
      idPc(pc),
      obtenerSesion()?.id
    ])
    return rows[0].nombre
  })
  manejar('conexiones:eliminar', async (_e, pc: unknown): Promise<string> => {
    await exigirMaestro()
    const { rows } = await pool.query<{ nombre: string }>('SELECT eliminar_pc($1, $2) AS nombre', [
      idPc(pc),
      obtenerSesion()?.id
    ])
    return rows[0].nombre
  })
  manejar('conexiones:cerrar-sesion', async (_e, pc: unknown): Promise<string> => {
    await exigirMaestro()
    const { rows } = await pool.query<{ nombre: string }>(
      'SELECT cerrar_sesion_pc($1, $2, $3) AS nombre',
      [idPc(pc), obtenerSesion()?.id, idDeEstaPc()]
    )
    return rows[0].nombre
  })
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
            `${p.nombre} | ${p.ip} | ${p.usuario || 'Sin sesion'} | ${p.rol} | ${p.version} | ${p.bloqueo ? 'Bloqueada' : p.conectada ? 'Conectada' : 'Sin contacto'} | ${p.ultimoContacto}`
        )
      ].join('\n')
    )
  })
}
