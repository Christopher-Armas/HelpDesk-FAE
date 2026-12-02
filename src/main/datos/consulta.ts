import type { QueryResultRow } from 'pg'
import { pool } from '../db'
import { leerPlazos } from './atencion'
import type { EtapaSinSolucion, TicketConsulta, TicketsDeEtapa } from '../../shared/tipos'

const iso = (fecha: Date | null): string | null => (fecha ? fecha.toISOString() : null)

// Todo lo que tiene la orden de trabajo de un ticket. Se completa con el WHERE de cada busqueda.
// Lo usan Consulta, Modificacion, Bajas y Reportes.
const SELECCION = `SELECT t.id, t.anio, t.numero, (SELECT nombre FROM repartos WHERE id = t.reparto_id) AS sigla, t.creado_en, t.estado_id,
         e.nombre AS estado, t.cedula,
         g.nombre || ' ' || p.nombres AS solicitante, r.nombre AS reparto, t.telefono,
         t.descripcion, t.tecnico_id, tc.nombres AS tecnico, t.motivo_espera,
         t.en_espera_desde, t.equipo_recibido_en, t.archivado_en,
         t.categoria_id, c.nombre AS categoria, t.falla_encontrada, t.solucion, t.motivo_anulacion,
         t.equipo_marca_modelo, t.equipo_entregado_por, t.equipo_devuelto_en,
         t.motivo_devolucion, t.equipo_retirado_por, t.equipo_codigo,
         t.equipo_entregado_cedula, t.equipo_retirado_cedula,
         (SELECT max(h.fecha) FROM ticket_historial h
           WHERE h.ticket_id = t.id AND h.estado_nuevo = 5) AS solucionado_en,
         (SELECT min(h.fecha) FROM ticket_historial h
           WHERE h.ticket_id = t.id AND h.estado_anterior = 1 AND h.estado_nuevo <> 6) AS atendido_en,
         d.nombre AS directoria, s.nombre AS seccion, tc.cedula AS tecnico_cedula, p.correo,
         tp.correo AS tecnico_correo,
         -- Prioridad (067). Se lee asi para que una base sin la 067 no falle (queda en Baja)
         (to_jsonb(t) ->> 'prioridad')::smallint AS prioridad,
         (to_jsonb(t) ->> 'caso_prioritario')::boolean AS caso_prioritario
  FROM tickets t
  JOIN estados e ON e.id = t.estado_id
  JOIN personal p ON p.cedula = t.cedula
  JOIN grados g ON g.id = p.grado_id
  JOIN repartos r ON r.id = p.reparto_id
  LEFT JOIN directorias d ON d.id = p.directoria_id
  LEFT JOIN secciones s ON s.id = p.seccion_id
  LEFT JOIN tecnicos tc ON tc.id = t.tecnico_id
  LEFT JOIN personal tp ON tp.cedula = tc.cedula
  LEFT JOIN categorias c ON c.id = t.categoria_id`

function aTicket(f: QueryResultRow): TicketConsulta {
  return {
    id: f.id,
    numero: f.numero,
    anio: f.anio,
    sigla: f.sigla,
    creadoEn: f.creado_en.toISOString(),
    estadoId: f.estado_id,
    estado: f.estado,
    cedula: f.cedula,
    solicitante: f.solicitante,
    reparto: f.reparto,
    telefono: f.telefono,
    descripcion: f.descripcion,
    tecnicoId: f.tecnico_id,
    tecnico: f.tecnico,
    motivoEspera: f.motivo_espera,
    enEsperaDesde: iso(f.en_espera_desde),
    equipoRecibidoEn: iso(f.equipo_recibido_en),
    archivadoEn: iso(f.archivado_en),
    categoriaId: f.categoria_id,
    categoria: f.categoria,
    fallaEncontrada: f.falla_encontrada,
    solucion: f.solucion,
    motivoAnulacion: f.motivo_anulacion,
    equipoModelo: f.equipo_marca_modelo,
    equipoEntregadoPor: f.equipo_entregado_por,
    equipoDevueltoEn: iso(f.equipo_devuelto_en),
    motivoDevolucion: f.motivo_devolucion,
    equipoRetiradoPor: f.equipo_retirado_por,
    equipoCodigo: f.equipo_codigo,
    equipoEntregadoCedula: f.equipo_entregado_cedula,
    equipoRetiradoCedula: f.equipo_retirado_cedula,
    solucionadoEn: iso(f.solucionado_en),
    atendidoEn: iso(f.atendido_en),
    directoria: f.directoria,
    seccion: f.seccion,
    tecnicoCedula: f.tecnico_cedula,
    correo: f.correo,
    tecnicoCorreo: f.tecnico_correo,
    prioridad: f.prioridad ?? 1,
    casoPrioritario: f.caso_prioritario === true
  }
}

// Consulta y Modificacion por cedula: todos los tickets de una persona, de cualquier estado,
// tambien los cerrados. Solo lee, nunca cambia nada. Del mas nuevo al mas antiguo.
// Las fechas y el estado los filtra la pantalla (una persona tiene pocos tickets).
export async function ticketsDePersona(cedula: string): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE t.cedula = $1 ORDER BY t.creado_en DESC, t.id DESC`,
    [cedula]
  )
  return rows.map(aTicket)
}

// Los ultimos tickets registrados, de cualquier persona ("Tickets recientes" de Consulta y
// Modificacion, 2026-11-17). Solo lee.
export async function ticketsRecientes(cuantos: number): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(`${SELECCION} ORDER BY t.creado_en DESC, t.id DESC LIMIT $1`, [
    cuantos
  ])
  return rows.map(aTicket)
}

// Un ticket por su id interno, de cualquier estado. null si no existe. Solo lee.
// Lo usan Modificacion y Bajas (para volver a traer la orden despues de cambiarla).
export async function ticketPorId(id: number): Promise<TicketConsulta | null> {
  const { rows } = await pool.query(`${SELECCION} WHERE t.id = $1`, [id])
  return rows.length > 0 ? aTicket(rows[0]) : null
}

// Un ticket por su reparto, su N.º y su ano (034 y 063), como lo escribe la persona: "7" de 2027
// de BAMAS es el BAMAS-007/2027. null si no existe. Lo usa Bajas. Solo lee.
export async function ticketPorNumero(
  numero: number,
  anio: number,
  repartoId: number
): Promise<TicketConsulta | null> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE t.numero = $1 AND t.anio = $2 AND t.reparto_id = $3`,
    [numero, anio, repartoId]
  )
  return rows.length > 0 ? aTicket(rows[0]) : null
}

// Reportes: los tickets registrados entre dos fechas (desde incluida, hasta sin incluir), de cualquier
// estado, del mas antiguo al mas nuevo. Estado, categoria y tecnico los filtra la pantalla. Solo lee.
export async function ticketsEntreFechas(desde: Date, hasta: Date): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE t.creado_en >= $1 AND t.creado_en < $2 ORDER BY t.creado_en, t.id`,
    [desde, hasta]
  )
  return rows.map(aTicket)
}

// Varios tickets por su numero (para imprimir sus ordenes), en orden de numero. Solo lee.
export async function ticketsPorNumeros(numeros: number[]): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(`${SELECCION} WHERE t.id = ANY($1) ORDER BY t.id`, [numeros])
  return rows.map(aTicket)
}

// Los tickets de un equipo, por su codigo (el sticker, 022), del mas nuevo al mas viejo. Control
// de equipos (033). Solo lee.
// Los tickets de un equipo por cualquiera de sus codigos: el del bien o el TIC (043)
export async function ticketsDeEquipo(codigos: string[]): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE t.equipo_codigo = ANY($1) ORDER BY t.creado_en DESC, t.id DESC`,
    [codigos]
  )
  return rows.map(aTicket)
}

// Equipos por devolver: los equipos devueltos sin solucion (ARCHIVADO, EN ESPERA desde la 029, o
// ya NO SOLUCIONADO), del mas reciente al mas antiguo, para que no "desaparezcan" de esa pantalla
// al devolverlos. Hasta 300. Solo lee.
export async function equiposDevueltos(): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE t.estado_id IN (3, 4, 7) AND t.equipo_devuelto_en IS NOT NULL
     ORDER BY t.equipo_devuelto_en DESC, t.id DESC LIMIT 300`
  )
  return rows.map(aTicket)
}

// Listas de Consulta de incidencias (029), con los plazos de la base. Solo lee.
// - espera: EN ESPERA (sus 30 dias), el que vence primero arriba.
// - archivados: ARCHIVADO (sus 3 meses), el que se cierra primero arriba.
// - cerrados: NO SOLUCIONADO, del mas reciente al mas antiguo (hasta 300).
export async function ticketsDeEtapa(etapa: EtapaSinSolucion): Promise<TicketsDeEtapa> {
  const donde = {
    espera: 't.estado_id = 3 ORDER BY t.en_espera_desde, t.id',
    archivados: 't.estado_id = 4 ORDER BY t.archivado_en, t.id',
    cerrados: 't.estado_id = 7 ORDER BY t.actualizado_en DESC, t.id DESC LIMIT 300'
  }[etapa]
  const { rows } = await pool.query(`${SELECCION} WHERE ${donde}`)
  return { tickets: rows.map(aTicket), ...(await leerPlazos()) }
}

// Bajas: todos los tickets dados de baja (ANULADO), del mas nuevo al mas antiguo. Solo lee.
export async function ticketsAnulados(): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE t.estado_id = 6 ORDER BY t.creado_en DESC, t.id DESC`
  )
  return rows.map(aTicket)
}
