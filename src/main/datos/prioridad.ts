import { pool } from '../db'
import type { GradoPrioridad, NivelPrioridad } from '../../shared/tipos'

// Prioridad por grado (migracion 067, 2026-11-30). Si la base todavia no tiene la 067, no hay
// prioridades: la app sigue funcionando como antes.
let hayPrioridad: boolean | null = null
export async function basePrioridad(): Promise<boolean> {
  if (hayPrioridad === null) {
    const { rows } = await pool.query<{ ok: boolean }>(
      "SELECT to_regprocedure('cambiar_prioridad_grado(integer,smallint)') IS NOT NULL AS ok"
    )
    hayPrioridad = rows[0]?.ok === true
  }
  return hayPrioridad
}

// Los grados con su prioridad y cuantas personas vigentes tienen cada uno
export async function prioridadesDeGrados(): Promise<GradoPrioridad[]> {
  if (!(await basePrioridad())) return []
  const { rows } = await pool.query<GradoPrioridad>(
    `SELECT g.id, g.nombre, g.prioridad,
            (SELECT count(*)::int FROM personal p WHERE p.grado_id = g.id AND p.vigente) AS personas
     FROM grados g
     ORDER BY g.prioridad DESC, g.nombre`
  )
  return rows
}

// Administracion: cambia la prioridad de un grado (vale para los tickets que se registren desde
// ahora). La base revisa que el nivel sea de 1 a 4.
export async function cambiarPrioridadGrado(id: number, nivel: NivelPrioridad): Promise<void> {
  await pool.query('SELECT cambiar_prioridad_grado($1, $2::smallint)', [id, nivel])
}
