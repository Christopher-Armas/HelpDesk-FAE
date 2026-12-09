import { hostname } from 'os'
import { pool } from '../db'
import { equiposDelPanel, equiposDePersona } from '../datos/equipos'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, exigirSesion, obtenerSesion } from '../sesion'
import {
  proponerUbicaciones,
  type CompletarUbicacion,
  type PanelRastreo,
  type PersonaRastreo,
  type ReemplazoEquipo,
  type UbicacionCompletada
} from '../../shared/rastreoEquipos'

function entero(v: unknown): v is number {
  return Number.isInteger(v) && Number(v) > 0
}
async function disponible(): Promise<boolean> {
  const { rows } = await pool.query(`SELECT
    to_regprocedure('completar_ubicacion_personal(text,integer,integer,integer,jsonb,text)') IS NOT NULL
    AND to_regprocedure('reemplazar_equipo(integer,integer,text,timestamp with time zone,timestamp with time zone,text,text,text)') IS NOT NULL AS listo`)
  return rows[0].listo
}
async function exigirDisponible(): Promise<void> {
  if (!(await disponible()))
    throw new Error('TICs debe habilitar las funciones de ubicación y reemplazo en el servidor.')
}

export function registrarIpcRastreo(): void {
  manejar('rastreo:consultar', async (): Promise<PanelRastreo> => {
    exigirSesion()
    const sesion = obtenerSesion()
    // Los equipos de baja no se rastrean ni cuentan como de la persona (2026-12-09): siguen en su
    // historial y en el Panel de equipos
    const [todos, personal, versiones, permiteCambios] = await Promise.all([
      equiposDelPanel('', null),
      pool.query<PersonaRastreo>(`SELECT p.cedula, concat_ws(' ',g.nombre,p.nombres) AS nombre,
        p.reparto_id AS "repartoId", r.nombre AS reparto, p.directoria_id AS "directoriaId",
        d.nombre AS directoria, p.seccion_id AS "seccionId", s.nombre AS seccion, p.vigente
        FROM personal p JOIN grados g ON g.id=p.grado_id JOIN repartos r ON r.id=p.reparto_id
        LEFT JOIN directorias d ON d.id=p.directoria_id LEFT JOIN secciones s ON s.id=p.seccion_id
        WHERE EXISTS(SELECT 1 FROM equipos e WHERE e.responsable_cedula=p.cedula AND e.estado <> 'BAJA')
        ORDER BY p.nombres`),
      pool.query<{ id: number; version: string }>(
        "SELECT id, actualizado_en::text AS version FROM equipos WHERE estado <> 'BAJA'"
      ),
      disponible()
    ])
    const equipos = todos.filter((e) => e.situacion !== 'BAJA')
    if (obtenerSesion() !== sesion) throw new Error('La sesión cambió. Vuelva a ingresar.')
    // No recortar una persona con varios equipos al preparar una propuesta.
    if (versiones.rows.length > equipos.length)
      throw new Error(
        'El inventario supera el límite de consulta. Solicite a TICs ampliar el control.'
      )
    return {
      equipos,
      personas: personal.rows,
      propuestas: proponerUbicaciones(equipos, personal.rows),
      permiteCambios,
      versiones: Object.fromEntries(versiones.rows.map((v) => [v.id, v.version]))
    }
  })
  manejar('rastreo:completar', async (_e, entrada: unknown): Promise<number> => {
    exigirAdministrador()
    const sesion = obtenerSesion()
    if (!Array.isArray(entrada) || !entrada.length || entrada.length > 500)
      throw new Error('Seleccione entre 1 y 500 personas.')
    const cedulas = new Set<string>()
    for (const valor of entrada) {
      const p = valor as CompletarUbicacion | null
      if (
        !p ||
        !/^\d{10}$/.test(p.cedula) ||
        cedulas.has(p.cedula) ||
        !entero(p.repartoId) ||
        !entero(p.directoriaId) ||
        (p.seccionId !== null && !entero(p.seccionId)) ||
        !Array.isArray(p.equipos) ||
        !p.equipos.length ||
        p.equipos.length > 100 ||
        p.equipos.some(
          (e) => !e || !entero(e.id) || typeof e.version !== 'string' || e.version.length > 50
        )
      ) {
        throw new Error('La propuesta no es válida. Actualice la consulta.')
      }
      cedulas.add(p.cedula)
    }
    await exigirDisponible()
    const cliente = await pool.connect()
    try {
      await cliente.query('BEGIN')
      await cliente.query("SET LOCAL lock_timeout = '5s'")
      await cliente.query("SET LOCAL statement_timeout = '30s'")
      for (const p of (entrada as CompletarUbicacion[])
        .slice()
        .sort((a, b) => a.cedula.localeCompare(b.cedula))) {
        await cliente.query('SELECT completar_ubicacion_personal($1,$2,$3,$4,$5,$6)', [
          p.cedula,
          p.repartoId,
          p.directoriaId,
          p.seccionId,
          JSON.stringify(p.equipos.slice().sort((a, b) => a.id - b.id)),
          hostname()
        ])
      }
      if (obtenerSesion() !== sesion) throw new Error('La sesión cambió. No se guardaron cambios.')
      await cliente.query('COMMIT')
      return entrada.length
    } catch (err) {
      await cliente.query('ROLLBACK')
      throw err
    } finally {
      cliente.release()
    }
  })
  // Altas: si la persona no tiene directoria o seccion y todos sus equipos activos coinciden,
  // se completan desde el inventario con la misma regla del rastreo. Solo llena datos vacios;
  // devuelve null cuando no hay nada que completar o los equipos no coinciden.
  manejar(
    'rastreo:completar-persona',
    async (_e, cedula: unknown): Promise<UbicacionCompletada | null> => {
      exigirSesion()
      const sesion = obtenerSesion()
      const c = String(cedula ?? '').trim()
      if (!/^\d{10}$/.test(c)) throw new Error('La cédula no es válida.')
      if (!(await disponible())) return null
      const [equipos, persona] = await Promise.all([
        equiposDePersona(c),
        pool.query<PersonaRastreo>(
          `SELECT p.cedula, concat_ws(' ',g.nombre,p.nombres) AS nombre,
        p.reparto_id AS "repartoId", r.nombre AS reparto, p.directoria_id AS "directoriaId",
        d.nombre AS directoria, p.seccion_id AS "seccionId", s.nombre AS seccion, p.vigente
        FROM personal p JOIN grados g ON g.id=p.grado_id JOIN repartos r ON r.id=p.reparto_id
        LEFT JOIN directorias d ON d.id=p.directoria_id LEFT JOIN secciones s ON s.id=p.seccion_id
        WHERE p.cedula=$1`,
          [c]
        )
      ])
      if (!persona.rows[0]) return null
      const propuesta = proponerUbicaciones(equipos, persona.rows)[0]
      if (!propuesta?.aplicable || !propuesta.directoriaId) return null
      const cliente = await pool.connect()
      try {
        await cliente.query('BEGIN')
        await cliente.query("SET LOCAL lock_timeout = '5s'")
        const { rows: versiones } = await cliente.query<{ id: number; version: string }>(
          `SELECT id, actualizado_en::text AS version FROM equipos
          WHERE responsable_cedula = $1 AND estado = 'ACTIVO' ORDER BY id`,
          [c]
        )
        await cliente.query('SELECT completar_ubicacion_personal($1,$2,$3,$4,$5,$6)', [
          c,
          propuesta.persona.repartoId,
          propuesta.directoriaId,
          propuesta.seccionId,
          JSON.stringify(versiones),
          hostname()
        ])
        if (obtenerSesion() !== sesion)
          throw new Error('La sesión cambió. No se guardaron cambios.')
        await cliente.query('COMMIT')
      } catch (err) {
        await cliente.query('ROLLBACK')
        throw err
      } finally {
        cliente.release()
      }
      return {
        directoriaId: propuesta.directoriaId,
        directoria: propuesta.directoria,
        seccionId: propuesta.seccionId,
        seccion: propuesta.seccion,
        equipos: propuesta.equipos.map((e) => e.codigoTic)
      }
    }
  )
  manejar('rastreo:reemplazar', async (_e, entrada: unknown): Promise<number[]> => {
    exigirSesion()
    const sesion = obtenerSesion()
    const p = entrada as ReemplazoEquipo | null
    if (
      !p ||
      !entero(p.anteriorId) ||
      !entero(p.nuevoId) ||
      p.anteriorId === p.nuevoId ||
      !/^\d{10}$/.test(p.cedula) ||
      typeof p.motivo !== 'string' ||
      !p.motivo.trim() ||
      p.motivo.length > 500 ||
      typeof p.anteriorVersion !== 'string' ||
      typeof p.nuevoVersion !== 'string' ||
      p.anteriorVersion.length > 50 ||
      p.nuevoVersion.length > 50
    )
      throw new Error('Revise los equipos y el motivo del reemplazo.')
    await exigirDisponible()
    const cliente = await pool.connect()
    try {
      await cliente.query('BEGIN')
      await cliente.query("SET LOCAL lock_timeout = '5s'")
      await cliente.query("SET LOCAL statement_timeout = '30s'")
      const { rows } = await cliente.query(
        'SELECT reemplazar_equipo($1,$2,$3,$4,$5,$6,$7,$8) AS movimientos',
        [
          p.anteriorId,
          p.nuevoId,
          p.cedula,
          p.anteriorVersion,
          p.nuevoVersion,
          p.motivo.trim(),
          sesion?.nombre,
          hostname()
        ]
      )
      if (obtenerSesion() !== sesion) throw new Error('La sesión cambió. No se guardaron cambios.')
      await cliente.query('COMMIT')
      return rows[0].movimientos
    } catch (err) {
      await cliente.query('ROLLBACK')
      throw err
    } finally {
      cliente.release()
    }
  })
}
