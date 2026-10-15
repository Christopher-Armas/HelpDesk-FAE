import { pool } from '../db'
import type { Categoria, TicketRegistrado } from '../../shared/tipos'

// Guarda el ticket. La base pone el número, el estado PENDIENTE, la fecha y hora,
// escribe el historial y completa el teléfono del escalafón si no tenía uno válido.
export async function guardarTicket(
  cedula: string,
  telefono: string,
  categoriaId: number,
  descripcion: string,
  pc: string
): Promise<TicketRegistrado> {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    // La PC queda en el historial de los cambios hechos en esta transacción
    await cliente.query(`SELECT set_config('helpdesk.pc', $1, true)`, [pc])
    const { rows } = await cliente.query<{ id: number; creado_en: Date }>(
      `INSERT INTO tickets (cedula, telefono, categoria_id, descripcion, pc_registro)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, creado_en`,
      [cedula, telefono, categoriaId, descripcion, pc]
    )
    await cliente.query('COMMIT')
    return { id: rows[0].id, creadoEn: rows[0].creado_en.toISOString() }
  } catch (error) {
    await cliente.query('ROLLBACK')
    throw error
  } finally {
    cliente.release()
  }
}

// Categorías activas para elegir en Altas
export async function listarCategorias(): Promise<Categoria[]> {
  const { rows } = await pool.query<Categoria>(
    'SELECT id, nombre FROM categorias WHERE activa ORDER BY id'
  )
  return rows
}
