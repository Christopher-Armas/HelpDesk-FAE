import { pool } from '../db'
import { telefonoValido } from '../../shared/telefono'
import type { Persona } from '../../shared/tipos'

// Busca a una persona del escalafón por su cédula. Devuelve null si no consta.
// Un teléfono con formato inválido se devuelve como null, para que el registro lo pida.
export async function buscarPersonaPorCedula(cedula: string): Promise<Persona | null> {
  const { rows } = await pool.query<Persona>(
    `SELECT p.cedula, p.nombres, g.nombre AS grado, r.nombre AS reparto, p.telefono
     FROM personal p
     JOIN grados g ON g.id = p.grado_id
     JOIN repartos r ON r.id = p.reparto_id
     WHERE p.cedula = $1`,
    [cedula]
  )
  const persona = rows[0]
  if (!persona) return null
  if (persona.telefono && !telefonoValido(persona.telefono)) persona.telefono = null
  return persona
}
