import { BrowserWindow, shell } from 'electron'
import { hostname } from 'os'
import { pool } from '../db'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, obtenerSesion } from '../sesion'
import {
  actualizarPersona,
  buscarPersonaPorCedula,
  guardarCorreo,
  opcionesDeCorreo,
  agregarDirectoria,
  agregarSeccion,
  agregarSubseccion,
  listarDirectorias,
  listarSecciones,
  listarSubsecciones
} from '../datos/personal'
import { equiposDePersona } from '../datos/equipos'
import { ticketsPorNumeros } from '../datos/consulta'
import { historialDeVarios } from '../datos/atencion'
import { ordenesPdf } from '../reportes'
import { telefonoValido } from '../../shared/telefono'
import {
  descripcionConEquipoAsignar,
  descripcionConEquipoNuevo
} from '../../shared/equipoPorRegistrar'
import { descripcionConServicio, esServicio } from '../../shared/servicioAfectado'
import type {
  OrdenSolicitante,
  ResumenSolicitante,
  Sesion,
  TicketRegistrado,
  UsuarioSolicitante
} from '../../shared/tipos'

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
  // PDF guardados por el solicitante en esta sesion: solo esos se pueden abrir desde el portal
  const guardados = new Map<string, Sesion>()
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
  // Quitar de la lista (077): la cuenta no se borra; queda desactivada y oculta. Vuelve si se
  // habilita otra vez a la persona
  manejar('usuarios:quitar-solicitante', async (_e, id: unknown) => {
    exigirAdministrador()
    if (!Number.isInteger(id) || Number(id) <= 0) throw new Error('Datos de usuario inválidos.')
    const s = obtenerSesion()
    await pool.query('SELECT quitar_solicitante($1, $2)', [id, s?.nombre ?? s?.usuario ?? ''])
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
      equipoNuevo?: unknown
      servicio?: unknown
      dejaEquipo?: unknown
      equipoAccion?: unknown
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
    // Equipo que no esta en el inventario: solo se describe; TICs lo registra al atender
    const equipoNuevo = d.equipoId == null ? String(d?.equipoNuevo ?? '').trim() : ''
    if (equipoNuevo.length > 200) throw new Error('Describa el equipo en hasta 200 caracteres.')
    // Servicio sin equipo (red, impresora u otro): primera linea de la orden (servicioAfectado.ts)
    const servicio =
      d.equipoId == null && !equipoNuevo && esServicio(d.servicio) ? d.servicio : null
    // Si deja el equipo en TICs (2026-12-03, como en Altas): solo cuando el problema es un equipo.
    // Quien lo entrega es la misma persona; la base empieza el plazo de 7 dias y rechaza la
    // recepcion en los ultimos dias del ano (031).
    const deja = d.dejaEquipo === true && (d.equipoId != null || !!equipoNuevo)
    const textoOrden = equipoNuevo
      ? d.equipoAccion === 'asignar'
        ? descripcionConEquipoAsignar(equipoNuevo, descripcion)
        : descripcionConEquipoNuevo(equipoNuevo, descripcion)
      : servicio
        ? descripcionConServicio(servicio, descripcion)
        : descripcion
    const trabajo = (async (): Promise<TicketRegistrado> => {
      const equipos = await equiposDePersona(s.cedula)
      const equipo = d.equipoId == null ? null : equipos.find((e) => e.id === d.equipoId)
      if (d.equipoId != null && !equipo) throw new Error('Elija uno de sus equipos asignados.')
      const quien = deja ? await buscarPersonaPorCedula(s.cedula) : null
      const entregadoPor = quien
        ? `${quien.grado ?? ''} ${quien.nombres}`.trim().toUpperCase()
        : null
      // El modelo que pide la base: el del inventario o, si no aparece, lo que describio
      const modelo = !deja
        ? null
        : equipo
          ? [equipo.marca, equipo.modelo].filter(Boolean).join(' ') || equipo.codigoTic
          : equipoNuevo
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
            textoOrden,
            hostname(),
            deja,
            entregadoPor,
            modelo,
            equipo?.codigoTic ?? null,
            deja ? s.cedula : null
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
  // Actualizar sus propios datos desde el portal (2026-12-02): ubicacion
  // (directoria, seccion, subseccion), telefono y correo. El grado y el reparto siguen como en el
  // escalafon: los cambia TICs (el reparto decide el numero del ticket).
  manejar('solicitudes:catalogos', async () => {
    await usuarioActivo()
    const [directorias, secciones, subsecciones] = await Promise.all([
      listarDirectorias(),
      listarSecciones(),
      listarSubsecciones()
    ])
    return { directorias, secciones, subsecciones }
  })
  // Su correo institucional sugerido, si no tiene uno
  manejar('solicitudes:opciones-correo', async (): Promise<string[]> => {
    const s = await usuarioActivo()
    return opcionesDeCorreo(s.cedula)
  })
  // Agregar una directoria, seccion o subseccion que no esta en la lista, como en Altas
  manejar(
    'solicitudes:agregar-ubicacion',
    async (_e, tipo: unknown, padreId: unknown, nombre: unknown): Promise<number> => {
      await usuarioActivo()
      const texto = String(nombre ?? '').trim()
      if (!texto || texto.length > 10) throw new Error('Escriba el nombre abreviado.')
      if (tipo === 'directoria') return agregarDirectoria(texto)
      if (!Number.isInteger(padreId) || Number(padreId) <= 0)
        throw new Error('Elija primero la anterior.')
      if (tipo === 'seccion') return agregarSeccion(Number(padreId), texto)
      if (tipo === 'subseccion') return agregarSubseccion(Number(padreId), texto)
      throw new Error('Tipo no válido.')
    }
  )
  manejar('solicitudes:actualizar-datos', async (_e, datos: unknown) => {
    const s = await usuarioActivo()
    const d = (datos ?? {}) as Record<string, unknown>
    const telefono = String(d.telefono ?? '').trim()
    if (!telefonoValido(telefono)) throw new Error('Escriba un teléfono válido.')
    const correo = String(d.correo ?? '')
      .trim()
      .toLowerCase()
    if (correo.length > 150 || (correo && !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(correo)))
      throw new Error('Escriba el correo como nombre@fae.mil.ec')
    const id = (v: unknown): number | null => {
      if (v == null) return null
      if (!Number.isInteger(v) || Number(v) <= 0)
        throw new Error('Elija una ubicación de la lista.')
      return Number(v)
    }
    const directoriaId = id(d.directoriaId)
    const seccionId = id(d.seccionId)
    const subseccionId = id(d.subseccionId)
    if (seccionId !== null && directoriaId === null) throw new Error('Falta la directoría.')
    if (subseccionId !== null && seccionId === null) throw new Error('Falta la sección.')
    // Que la seccion sea de la directoria y la subseccion de la seccion
    const [secciones, subsecciones] = await Promise.all([listarSecciones(), listarSubsecciones()])
    if (
      seccionId !== null &&
      secciones.find((x) => x.id === seccionId)?.directoriaId !== directoriaId
    )
      throw new Error('La sección no es de esa directoría.')
    if (
      subseccionId !== null &&
      subsecciones.find((x) => x.id === subseccionId)?.seccionId !== seccionId
    )
      throw new Error('La subsección no es de esa sección.')
    const persona = await buscarPersonaPorCedula(s.cedula)
    if (!persona) throw new Error('No consta en el escalafón. Consulte a TICs.')
    await actualizarPersona(
      s.cedula,
      {
        gradoId: persona.gradoId,
        repartoId: persona.repartoId,
        telefono,
        directoriaId,
        seccionId,
        subseccionId
      },
      hostname()
    )
    if (correo !== (persona.correo ?? '')) await guardarCorreo(s.cedula, correo, hostname())
    return buscarPersonaPorCedula(s.cedula)
  })

  // Inicio del portal: solo las ordenes de la propia persona (por su cedula)
  manejar('solicitudes:resumen', async (): Promise<ResumenSolicitante> => {
    const s = await usuarioActivo()
    const [{ rows }, equipos, lista] = await Promise.all([
      pool.query(
        `SELECT count(*) FILTER (WHERE estado_id = 1)::int AS esperando,
                count(*) FILTER (WHERE estado_id = 2)::int AS atendiendo,
                count(*) FILTER (WHERE estado_id = 3)::int AS en_espera,
                count(*) FILTER (WHERE estado_id = 5
                  AND creado_en >= date_trunc('year', now()))::int AS solucionadas
           FROM tickets WHERE cedula = $1`,
        [s.cedula]
      ),
      equiposDePersona(s.cedula),
      pool.query(
        `SELECT t.id, t.anio, t.numero, r.nombre AS sigla, t.creado_en, t.estado_id,
                e.nombre AS estado, t.descripcion, t.equipo_codigo, tc.nombres AS tecnico
           FROM tickets t
           JOIN estados e ON e.id = t.estado_id
           LEFT JOIN repartos r ON r.id = t.reparto_id
           LEFT JOIN tecnicos tc ON tc.id = t.tecnico_id
          WHERE t.cedula = $1
          ORDER BY t.creado_en DESC
          LIMIT 100`,
        [s.cedula]
      )
    ])
    const f = rows[0]
    return {
      esperando: f.esperando,
      atendiendo: f.atendiendo,
      enEspera: f.en_espera,
      solucionadasAnio: f.solucionadas,
      equipos: equipos.length,
      ordenes: lista.rows.map((o): OrdenSolicitante => ({
        id: o.id,
        anio: o.anio,
        numero: o.numero,
        sigla: o.sigla,
        creadoEn: o.creado_en.toISOString(),
        estadoId: o.estado_id,
        estado: o.estado,
        descripcion: o.descripcion,
        equipoCodigo: o.equipo_codigo,
        tecnico: o.tecnico ?? null
      }))
    }
  })
  // "Abrir" del aviso tras guardar la orden en PDF (2026-12-02): solo un PDF que la persona acaba
  // de guardar en esta sesion
  manejar('solicitudes:abrir', async (_e, ruta: unknown): Promise<string> => {
    await usuarioActivo()
    const texto = String(ruta ?? '')
    if (guardados.get(texto) !== obtenerSesion())
      throw new Error('Solo se abren sus órdenes guardadas.')
    return shell.openPath(texto)
  })
  manejar('solicitudes:imprimir', async (e, id: unknown): Promise<string | null> => {
    const s = await usuarioActivo()
    if (!Number.isInteger(id) || Number(id) <= 0) throw new Error('Elija una orden válida.')
    const tickets = await ticketsPorNumeros([Number(id)])
    if (tickets.length !== 1 || tickets[0].cedula !== s.cedula)
      throw new Error('Solo puede imprimir sus propias órdenes.')
    const historial = await historialDeVarios([Number(id)])
    const equipos = await equiposDePersona(s.cedula)
    const ruta = await ordenesPdf(BrowserWindow.fromWebContents(e.sender), [
      {
        ticket: tickets[0],
        eventos: historial.get(Number(id)) ?? [],
        equipo:
          equipos.find((x) => [x.codigo, x.codigoTic].includes(tickets[0].equipoCodigo ?? '')) ??
          null
      }
    ])
    if (ruta) guardados.set(ruta, obtenerSesion()!)
    return ruta
  })
}
