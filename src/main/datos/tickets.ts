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
  // registrar_ticket devuelve el id interno (numero); el N.º del año sale del ticket guardado
  const { rows } = await pool.query<{ id: number; creado: Date; anio: number; numero: number }>(
    `SELECT r.numero AS id, r.creado, t.anio, t.numero
     FROM registrar_ticket($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) r
     JOIN tickets t ON t.id = r.numero`,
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
  const f = rows[0]
  return { id: f.id, numero: f.numero, anio: f.anio, creadoEn: f.creado.toISOString() }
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
