import { pool } from '../db'
import type { Persona } from '../../shared/tipos'

// Busca a una persona del escalafón por su cédula. Devuelve null si no consta.
export async function buscarPersonaPorCedula(cedula: string): Promise<Persona | null> {
  const { rows } = await pool.query<Persona>(
    `SELECT p.cedula, p.nombres, g.nombre AS grado, r.nombre AS reparto
     FROM personal p
     JOIN grados g ON g.id = p.grado_id
     JOIN repartos r ON r.id = p.reparto_id
     WHERE p.cedula = $1`,
    [cedula]
  )
  return rows[0] ?? null
}
