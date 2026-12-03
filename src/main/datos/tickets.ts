import { pool } from '../db'
import type {
  Categoria,
  DatosEquipo,
  NumeroReservado,
  PrioridadTicket,
  TicketRegistrado
} from '../../shared/tipos'
import { basePrioridad } from './prioridad'

// Aparta el numero del ticket al presionar "Generar ticket" (migracion 003), con su N.º del ano
// (034) en el contador del reparto elegido (063). Nunca se repite, aunque varias PCs generen a la vez.
export async function reservarNumero(pc: string, repartoId: number): Promise<NumeroReservado> {
  const { rows } = await pool.query<NumeroReservado>(
    'SELECT id, anio, numero, sigla FROM reservar_ticket_del_anio($1, $2)',
    [pc, repartoId]
  )
  return rows[0]
}

// Registra el ticket con el numero reservado. La base pone el estado PENDIENTE y la fecha y hora,
// escribe el historial y completa el telefono del escalafon si no tenia uno valido.
// La categoria no va aqui: la elige el tecnico al solucionar (migracion 002).
// Si la persona deja el equipo en TICs, empieza el plazo de 7 dias (migracion 006) y se anota
// quien lo deja y el modelo (migracion 010), con la cedula de quien lo deja (025). equipo es null
// si no deja el equipo.
// codigo: identificador TIC automatico del equipo elegido; null para servicios sin equipo.
// Los registros anteriores pueden conservar el codigo del bien; las consultas admiten ambos.
export async function guardarTicket(
  numero: number,
  cedula: string,
  telefono: string,
  descripcion: string,
  pc: string,
  equipo: DatosEquipo | null,
  codigo: string | null,
  // Prioridad elegida en Altas (067); null: la del grado. Sin la 067 en la base no se manda.
  prioridad: PrioridadTicket | null = null
): Promise<TicketRegistrado> {
  const datos = [
    numero,
    cedula,
    telefono,
    descripcion,
    pc,
    equipo !== null,
    equipo?.entregadoPor ?? null,
    equipo?.modelo ?? null,
    codigo,
    equipo?.entregadoCedula ?? null
  ]
  const conPrioridad = await basePrioridad()
  // registrar_ticket devuelve el id interno (numero)
  const { rows } = await pool.query<{ numero: number; creado: Date }>(
    conPrioridad
      ? 'SELECT numero, creado FROM registrar_ticket($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::smallint, $12)'
      : 'SELECT numero, creado FROM registrar_ticket($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
    conPrioridad
      ? [...datos, prioridad?.nivel ?? null, prioridad?.casoPrioritario ?? false]
      : datos
  )
  const { numero: id, creado } = rows[0]
  // El N.º del ano se lee aparte, ya guardado el ticket: en la misma consulta que lo registra la
  // base todavia no ve la fila nueva (por eso el 2026-11-09 el 009 se guardo pero la app aviso un
  // error, y al reintentar dijo que el numero ya se uso)
  const ticket = await pool.query<{ anio: number; numero: number; sigla: string }>(
    `SELECT anio, numero, (SELECT nombre FROM repartos WHERE id = reparto_id) AS sigla
     FROM tickets WHERE id = $1`,
    [id]
  )
  const { anio, numero: numeroDelAnio, sigla } = ticket.rows[0]
  return { id, numero: numeroDelAnio, anio, sigla, creadoEn: creado.toISOString() }
}

// Si hoy se reciben equipos (migracion 031): no en los ultimos dias del ano, porque su plazo de 7
// dias pasaria al ano siguiente. dias: cuantos dias del final del ano no se reciben.
export async function recibeEquipos(): Promise<{ permitido: boolean; dias: number }> {
  const { rows } = await pool.query<{ permitido: boolean; dias: number }>(
    `SELECT recibe_equipos() AS permitido,
            (SELECT valor::int FROM configuracion WHERE clave = 'dias_sin_recibir_fin_anio') AS dias`
  )
  return rows[0]
}

// Categorias activas, para que el tecnico elija una al solucionar
export async function listarCategorias(): Promise<Categoria[]> {
  const { rows } = await pool.query<Categoria>(
    'SELECT id, nombre, alcance FROM categorias WHERE activa ORDER BY id'
  )
  return rows
}
