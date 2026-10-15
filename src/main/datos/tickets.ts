import { pool } from '../db'
import type { TicketRegistrado } from '../../shared/tipos'

// Guarda el ticket; la base pone el número, el estado PENDIENTE y la fecha y hora.
// Si el escalafón no tenía un teléfono válido, se completa con el que se registró
// (en la misma transacción; nunca se sobrescribe un teléfono válido).
export async function guardarTicket(
  cedula: string,
  telefono: string,
  descripcion: string
): Promise<TicketRegistrado> {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const { rows } = await cliente.query<{ id: number; creado_en: Date }>(
      `INSERT INTO tickets (cedula, telefono, descripcion) VALUES ($1, $2, $3)
       RETURNING id, creado_en`,
      [cedula, telefono, descripcion]
    )
    await cliente.query(
      `UPDATE personal SET telefono = $2
       WHERE cedula = $1 AND (telefono IS NULL OR telefono !~ '^(09[0-9]{8}|0[2-7][0-9]{7})$')`,
      [cedula, telefono]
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
