import { BrowserWindow } from 'electron'
import { hostname } from 'os'
import { pool } from '../db'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, obtenerSesion } from '../sesion'
import { buscarPersonaPorCedula } from '../datos/personal'
import { equiposDePersona } from '../datos/equipos'
import { ticketsPorNumeros } from '../datos/consulta'
import { historialDeVarios } from '../datos/atencion'
import { ordenesPdf } from '../reportes'
import { telefonoValido } from '../../shared/telefono'
import type { Sesion, TicketRegistrado, UsuarioSolicitante } from '../../shared/tipos'

async function usuarioActivo(): Promise<Sesion & { cedula: string }> {
  const sesion = obtenerSesion()
  if (sesion?.rol !== 'usuario' || !sesion.cedula) throw new Error('Entre como usuario.')
  const { rows } = await pool.query('SELECT * FROM estado_solicitante($1)', [sesion.id])
  if (obtenerSesion() !== sesion || rows[0]?.cedula !== sesion.cedula) {
    throw new Error('Su acceso ya no está activo. Cierre la sesión y consulte a TICs.')
  }
  if (rows[0].clave_temporal) throw new Error('Cambie su clave temporal antes de continuar.')
  return { ...sesion, cedula: sesion.cedula }
}

export function registrarIpcSolicitudes(): void {
  const registradas = new Map<string, { sesion: Sesion; trabajo: Promise<TicketRegistrado> }>()
  manejar('usuarios:solicitantes', async (): Promise<UsuarioSolicitante[]> => {
    exigirAdministrador()
    const sesion = obtenerSesion()
    const { rows } = await pool.query(`
      SELECT u.*, p.reparto_id, r.nombre AS reparto, p.directoria_id,
        d.nombre AS directoria, p.vigente
      FROM listar_solicitantes() u
      JOIN personal p ON p.cedula = u.cedula
      JOIN repartos r ON r.id = p.reparto_id
      LEFT JOIN directorias d ON d.id = p.directoria_id
      ORDER BY u.nombre, u.cedula
    `)
    if (obtenerSesion() !== sesion) throw new Error('La sesión ha cambiado. Vuelva a ingresar.')
    return rows.map((r) => ({
      id: r.id,
      cedula: r.cedula,
      nombre: r.nombre,
      repartoId: r.reparto_id,
      reparto: r.reparto,
      directoriaId: r.directoria_id,
      directoria: r.directoria,
      vigente: r.vigente,
      activo: r.activo,
      claveTemporal: r.clave_temporal,
      bloqueado: r.bloqueado
    }))
  })
  manejar('usuarios:habilitar-solicitante', async (_e, cedula: unknown): Promise<string> => {
    exigirAdministrador()
    if (!/^\d{10}$/.test(String(cedula ?? ''))) throw new Error('Escriba la cédula de 10 dígitos.')
    const { rows } = await pool.query('SELECT habilitar_solicitante($1) AS clave', [cedula])
    return rows[0].clave
  })
  manejar('usuarios:activar-solicitante', async (_e, id: unknown, activo: unknown) => {
    exigirAdministrador()
    if (!Number.isInteger(id) || Number(id) <= 0 || typeof activo !== 'boolean')
      throw new Error('Datos de usuario inválidos.')
    await pool.query('SELECT activar_solicitante($1, $2)', [id, activo])
  })
  manejar('solicitudes:datos', async () => {
    const s = await usuarioActivo()
    const [persona, equipos] = await Promise.all([
      buscarPersonaPorCedula(s.cedula),
      equiposDePersona(s.cedula)
    ])
    return { persona, equipos }
  })
  manejar('solicitudes:registrar', async (_e, datos: unknown): Promise<TicketRegistrado> => {
    const s = await usuarioActivo()
    const sesion = obtenerSesion()!
    const d = datos as {
      clave?: unknown
      telefono?: unknown
      descripcion?: unknown
      equipoId?: unknown
    }
    const clave = String(d?.clave ?? '')
    if (!/^[a-zA-Z0-9-]{16,64}$/.test(clave)) throw new Error('Vuelva a abrir el formulario.')
    for (const [k, v] of registradas) if (v.sesion !== sesion) registradas.delete(k)
    const anterior = registradas.get(clave)
    if (anterior) return anterior.trabajo
    if (registradas.size >= 100)
      throw new Error('Cierre la sesión y vuelva a entrar para generar más órdenes.')
    const telefono = String(d?.telefono ?? '').trim()
    const descripcion = String(d?.descripcion ?? '').trim()
    if (!telefonoValido(telefono)) throw new Error('Escriba un teléfono válido.')
    if (!descripcion || descripcion.length > 4000)
      throw new Error('Describa el problema en hasta 4000 caracteres.')
    const trabajo = (async (): Promise<TicketRegistrado> => {
      const equipos = await equiposDePersona(s.cedula)
      const equipo = d.equipoId == null ? null : equipos.find((e) => e.id === d.equipoId)
      if (d.equipoId != null && !equipo) throw new Error('Elija uno de sus equipos asignados.')
      const cliente = await pool.connect()
      try {
        await cliente.query('BEGIN')
        if (obtenerSesion() !== sesion) throw new Error('La sesión cambió. Vuelva a entrar.')
        const estado = await cliente.query('SELECT * FROM estado_solicitante($1)', [sesion.id])
        if (estado.rows[0]?.cedula !== s.cedula || estado.rows[0]?.clave_temporal)
          throw new Error('Su acceso no está habilitado.')
        // El N.º sale del contador del reparto de la persona (063)
        const reserva = await cliente.query(
          `SELECT * FROM reservar_ticket_del_anio($1,
             (SELECT reparto_id FROM personal WHERE cedula = $2))`,
          [hostname(), s.cedula]
        )
        const id = reserva.rows[0].id
        const resultado = await cliente.query(
          'SELECT * FROM registrar_ticket($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
          [
            id,
            s.cedula,
            telefono,
            descripcion,
            hostname(),
            false,
            null,
            null,
            equipo ? (equipo.codigo ?? equipo.codigoTic) : null,
            null
          ]
        )
        const { rows } = await cliente.query(
          `SELECT anio, numero, (SELECT nombre FROM repartos WHERE id = reparto_id) AS sigla
           FROM tickets WHERE id = $1`,
          [id]
        )
        await cliente.query('COMMIT')
        return {
          id,
          anio: rows[0].anio,
          numero: rows[0].numero,
          sigla: rows[0].sigla,
          creadoEn: resultado.rows[0].creado.toISOString()
        }
      } catch (err) {
        await cliente.query('ROLLBACK')
        throw err
      } finally {
        cliente.release()
      }
    })()
    registradas.set(clave, { sesion, trabajo })
    try {
      return await trabajo
    } catch (err) {
      registradas.delete(clave)
      throw err
    }
  })
  manejar('solicitudes:imprimir', async (e, id: unknown): Promise<string | null> => {
    const s = await usuarioActivo()
    if (!Number.isInteger(id) || Number(id) <= 0) throw new Error('Elija una orden válida.')
    const tickets = await ticketsPorNumeros([Number(id)])
    if (tickets.length !== 1 || tickets[0].cedula !== s.cedula)
      throw new Error('Solo puede imprimir sus propias órdenes.')
    const historial = await historialDeVarios([Number(id)])
    const equipos = await equiposDePersona(s.cedula)
    return ordenesPdf(BrowserWindow.fromWebContents(e.sender), [
      {
        ticket: tickets[0],
        eventos: historial.get(Number(id)) ?? [],
        equipo:
          equipos.find((x) => [x.codigo, x.codigoTic].includes(tickets[0].equipoCodigo ?? '')) ??
          null
      }
    ])
  })
}
