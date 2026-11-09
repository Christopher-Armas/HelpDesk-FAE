import { pool } from '../db'
import type { Categoria, DatosEquipo, NumeroReservado, TicketRegistrado } from '../../shared/tipos'

// Aparta el número del ticket al presionar "Generar ticket" (migración 003), con su N.º del año
// (034). Nunca se repite, aunque varias PCs generen a la vez.
export async function reservarNumero(pc: string): Promise<NumeroReservado> {
  const { rows } = await pool.query<NumeroReservado>(
    'SELECT id, anio, numero FROM reservar_ticket_del_anio($1)',
    [pc]
  )
  return rows[0]
}

// Registra el ticket con el número reservado. La base pone el estado PENDIENTE y la fecha y hora,
// escribe el historial y completa el teléfono del escalafón si no tenía uno válido.
// La categoría no va aquí: la elige el técnico al solucionar (migración 002).
// Si la persona deja el equipo en TICs, empieza el plazo de 7 días (migración 006) y se anota
// quién lo deja y el modelo (migración 010), con la cédula de quien lo deja (025). equipo es null
// si no deja el equipo.
// codigo: el sticker del equipo (migración 022), opcional aunque no deje el equipo; la base lo deja en
// MAYÚSCULAS.
export async function guardarTicket(
  numero: number,
  cedula: string,
  telefono: string,
  descripcion: string,
  pc: string,
  equipo: DatosEquipo | null,
  codigo: string | null
): Promise<TicketRegistrado> {
  // registrar_ticket devuelve el id interno (numero)
  const { rows } = await pool.query<{ numero: number; creado: Date }>(
    'SELECT numero, creado FROM registrar_ticket($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)',
    [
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
  )
  const { numero: id, creado } = rows[0]
  // El N.º del año se lee aparte, ya guardado el ticket: en la misma consulta que lo registra la
  // base todavía no ve la fila nueva (por eso el 2026-11-09 el 009 se guardó pero la app avisó un
  // error, y al reintentar dijo que el número ya se usó)
  const ticket = await pool.query<{ anio: number; numero: number }>(
    'SELECT anio, numero FROM tickets WHERE id = $1',
    [id]
  )
  const { anio, numero: numeroDelAnio } = ticket.rows[0]
  return { id, numero: numeroDelAnio, anio, creadoEn: creado.toISOString() }
}

// Si hoy se reciben equipos (migración 031): no en los últimos días del año, porque su plazo de 7
// días pasaría al año siguiente. dias: cuántos días del final del año no se reciben.
export async function recibeEquipos(): Promise<{ permitido: boolean; dias: number }> {
  const { rows } = await pool.query<{ permitido: boolean; dias: number }>(
    `SELECT recibe_equipos() AS permitido,
            (SELECT valor::int FROM configuracion WHERE clave = 'dias_sin_recibir_fin_anio') AS dias`
  )
  return rows[0]
}

// Categorías activas, para que el técnico elija una al solucionar
export async function listarCategorias(): Promise<Categoria[]> {
  const { rows } = await pool.query<Categoria>(
    'SELECT id, nombre FROM categorias WHERE activa ORDER BY id'
  )
  return rows
}
