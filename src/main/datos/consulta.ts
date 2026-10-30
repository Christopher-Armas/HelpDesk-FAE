import type { QueryResultRow } from 'pg'
import { pool } from '../db'
import type { TicketConsulta } from '../../shared/tipos'

const iso = (fecha: Date | null): string | null => (fecha ? fecha.toISOString() : null)

// Todo lo que tiene la orden de trabajo de un ticket. Se completa con el WHERE de cada búsqueda.
// Lo usan Consulta, Modificación, Bajas y Reportes.
const SELECCION = `SELECT t.id, t.creado_en, t.estado_id, e.nombre AS estado, t.cedula,
         g.nombre || ' ' || p.nombres AS solicitante, r.nombre AS reparto, t.telefono,
         t.descripcion, t.tecnico_id, tc.nombres AS tecnico, t.motivo_espera,
         t.en_espera_desde, t.equipo_recibido_en, t.archivado_en,
         c.nombre AS categoria, t.falla_encontrada, t.solucion, t.motivo_anulacion,
         t.equipo_marca_modelo, t.equipo_entregado_por, t.equipo_devuelto_en,
         t.motivo_devolucion, t.equipo_retirado_por, t.equipo_codigo,
         t.equipo_entregado_cedula, t.equipo_retirado_cedula
  FROM tickets t
  JOIN estados e ON e.id = t.estado_id
  JOIN personal p ON p.cedula = t.cedula
  JOIN grados g ON g.id = p.grado_id
  JOIN repartos r ON r.id = p.reparto_id
  LEFT JOIN tecnicos tc ON tc.id = t.tecnico_id
  LEFT JOIN categorias c ON c.id = t.categoria_id`

function aTicket(f: QueryResultRow): TicketConsulta {
  return {
    id: f.id,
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
    equipoRetiradoCedula: f.equipo_retirado_cedula
  }
}

// Consulta y Modificación por cédula: todos los tickets de una persona, de cualquier estado,
// también los cerrados. Solo lee, nunca cambia nada. Del más nuevo al más antiguo.
// Las fechas y el estado los filtra la pantalla (una persona tiene pocos tickets).
export async function ticketsDePersona(cedula: string): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE t.cedula = $1 ORDER BY t.creado_en DESC, t.id DESC`,
    [cedula]
  )
  return rows.map(aTicket)
}

// Un ticket por su N.º, de cualquier estado. null si no existe. Solo lee.
// Lo usan Bajas y Modificación (para volver a traer la orden después de corregirla).
export async function ticketPorNumero(numero: number): Promise<TicketConsulta | null> {
  const { rows } = await pool.query(`${SELECCION} WHERE t.id = $1`, [numero])
  return rows.length > 0 ? aTicket(rows[0]) : null
}

// Reportes: los tickets registrados entre dos fechas (desde incluida, hasta sin incluir), de cualquier
// estado, del más antiguo al más nuevo. Estado, categoría y técnico los filtra la pantalla. Solo lee.
export async function ticketsEntreFechas(desde: Date, hasta: Date): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE t.creado_en >= $1 AND t.creado_en < $2 ORDER BY t.creado_en, t.id`,
    [desde, hasta]
  )
  return rows.map(aTicket)
}

// Varios tickets por su número (para imprimir sus órdenes), en orden de número. Solo lee.
export async function ticketsPorNumeros(numeros: number[]): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(`${SELECCION} WHERE t.id = ANY($1) ORDER BY t.id`, [numeros])
  return rows.map(aTicket)
}

// Bajas: todos los tickets dados de baja (ANULADO), del más nuevo al más antiguo. Solo lee.
export async function ticketsAnulados(): Promise<TicketConsulta[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE t.estado_id = 6 ORDER BY t.creado_en DESC, t.id DESC`
  )
  return rows.map(aTicket)
}
