import { pool } from '../db'
import type { DirectoriaConSecciones, NivelCatalogo } from '../../shared/tipos'

// Directorías con sus secciones y subsecciones, y cuántas personas tiene cada una
// (pantalla del administrador, migraciones 019 y 020)
export async function listarDirectoriasConSecciones(): Promise<DirectoriaConSecciones[]> {
  const { rows } = await pool.query(
    `SELECT d.id, d.nombre,
            (SELECT count(*)::int FROM personal p WHERE p.directoria_id = d.id) AS personas,
            coalesce((
              SELECT json_agg(json_build_object(
                'id', s.id, 'nombre', s.nombre,
                'personas', (SELECT count(*)::int FROM personal p WHERE p.seccion_id = s.id),
                'subsecciones', coalesce((
                  SELECT json_agg(json_build_object(
                    'id', ss.id, 'nombre', ss.nombre,
                    'personas', (SELECT count(*)::int FROM personal p WHERE p.subseccion_id = ss.id)
                  ) ORDER BY ss.nombre)
                  FROM subsecciones ss WHERE ss.seccion_id = s.id), '[]')
              ) ORDER BY s.nombre)
              FROM secciones s WHERE s.directoria_id = d.id), '[]') AS secciones
     FROM directorias d
     ORDER BY d.nombre`
  )
  return rows
}

const FUNCION_RENOMBRAR: Record<NivelCatalogo, string> = {
  directoria: 'renombrar_directoria',
  seccion: 'renombrar_seccion',
  subseccion: 'renombrar_subseccion'
}
const FUNCION_UNIR: Record<NivelCatalogo, string> = {
  directoria: 'unir_directorias',
  seccion: 'unir_secciones',
  subseccion: 'unir_subsecciones'
}

// Correcciones (migraciones 019 y 020). Cada una queda en catalogo_historial con el administrador
// y la PC.
export async function renombrar(
  que: NivelCatalogo,
  id: number,
  nombre: string,
  admin: string,
  pc: string
): Promise<void> {
  await pool.query(`SELECT ${FUNCION_RENOMBRAR[que]}($1, $2, $3, $4)`, [id, nombre, admin, pc])
}

// Une "origen" (la mal escrita) con "destino" (la correcta). Devuelve cuántas personas cambiaron.
export async function unir(
  que: NivelCatalogo,
  origen: number,
  destino: number,
  admin: string,
  pc: string
): Promise<number> {
  const { rows } = await pool.query<{ n: number }>(
    `SELECT ${FUNCION_UNIR[que]}($1, $2, $3, $4) AS n`,
    [origen, destino, admin, pc]
  )
  return rows[0].n
}
