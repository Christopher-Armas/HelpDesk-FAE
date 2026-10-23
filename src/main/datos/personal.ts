import { pool } from '../db'
import { telefonoValido } from '../../shared/telefono'
import type { ItemEscalafon, Persona } from '../../shared/tipos'

// Busca a una persona del escalafón por su cédula. Devuelve null si no consta.
// Un teléfono con formato inválido se devuelve como null, para que el registro lo pida.
export async function buscarPersonaPorCedula(cedula: string): Promise<Persona | null> {
  const { rows } = await pool.query<Persona>(
    `SELECT p.cedula, p.nombres, p.grado_id AS "gradoId", g.nombre AS grado,
            p.reparto_id AS "repartoId", r.nombre AS reparto, p.telefono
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

// "Actualizar datos" en Altas: cambia el grado, el reparto y el teléfono en el escalafón y la base
// anota cada cambio en personal_historial (migración 009). Devuelve cuántos datos cambiaron.
export async function actualizarPersona(
  cedula: string,
  gradoId: number,
  repartoId: number,
  telefono: string,
  pc: string
): Promise<number> {
  const { rows } = await pool.query<{ n: number }>(
    'SELECT actualizar_personal($1, $2, $3, $4, $5) AS n',
    [cedula, gradoId, repartoId, telefono, pc]
  )
  return rows[0].n
}

// Listas para corregir el grado o el reparto en Altas (migración 009)
export async function listarGrados(): Promise<ItemEscalafon[]> {
  const { rows } = await pool.query<ItemEscalafon>('SELECT id, nombre FROM grados ORDER BY nombre')
  return rows
}

export async function listarRepartos(): Promise<ItemEscalafon[]> {
  const { rows } = await pool.query<ItemEscalafon>(
    'SELECT id, nombre FROM repartos ORDER BY nombre'
  )
  return rows
}
