import { randomUUID } from 'crypto'
import { pool } from '../db'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, obtenerSesion } from '../sesion'
import type {
  CandidatoSolicitante,
  ResultadoHabilitacion,
  Sesion,
  VistaHabilitacion
} from '../../shared/tipos'

export function registrarIpcHabilitacionSolicitantes(): void {
  let vista: { id: string; sesion: Sesion; cedulas: Set<string>; vence: number } | null = null
  let procesando = false
  manejar(
    'usuarios:preparar-habilitacion',
    async (_e, filtro: unknown): Promise<VistaHabilitacion> => {
      exigirAdministrador()
      if (procesando) throw new Error('Espere a que termine el lote actual.')
      const sesion = obtenerSesion()!
      const disponible = await pool.query(
        "SELECT to_regprocedure('habilitar_solicitantes_nuevos(text[])') IS NOT NULL AS ok"
      )
      if (!disponible.rows[0]?.ok)
        throw new Error('La habilitación por grupos aún no está disponible. Comuníquese con TICs.')
      const f = filtro as {
        tipo?: unknown
        cedula?: unknown
        directoriaId?: unknown
        repartoId?: unknown
      }
      let condicion: string
      let parametros: unknown[] = []
      if (f?.tipo === 'individual' && /^\d{10}$/.test(String(f.cedula ?? ''))) {
        condicion = 'p.cedula = $1'
        parametros = [f.cedula]
      } else if (
        f?.tipo === 'reparto' &&
        Number.isInteger(f.repartoId) &&
        Number(f.repartoId) > 0
      ) {
        condicion = 'p.reparto_id = $1'
        parametros = [f.repartoId]
      } else if (
        f?.tipo === 'directoria' &&
        (f.directoriaId === null ||
          (Number.isInteger(f.directoriaId) && Number(f.directoriaId) > 0))
      ) {
        condicion = 'p.directoria_id IS NOT DISTINCT FROM $1::integer'
        parametros = [f.directoriaId]
      } else if (f?.tipo === 'todos') condicion = 'true'
      else
        throw new Error('Elija un reparto, una directoría, una persona o todo el personal vigente.')
      const { rows } = await pool.query<CandidatoSolicitante>(
        `
      SELECT p.cedula, concat_ws(' ', g.nombre, p.nombres) AS nombre, r.nombre AS reparto,
        d.nombre AS directoria, (u.id IS NOT NULL) AS "tieneCuenta", u.activo
      FROM personal p JOIN grados g ON g.id=p.grado_id JOIN repartos r ON r.id=p.reparto_id
      LEFT JOIN directorias d ON d.id=p.directoria_id
      LEFT JOIN listar_solicitantes() u ON u.cedula=p.cedula
      WHERE p.vigente AND p.cedula ~ '^[0-9]{10}$' AND (${condicion}) ORDER BY p.nombres, p.cedula`,
        parametros
      )
      if (obtenerSesion() !== sesion)
        throw new Error('La sesión cambió. Vuelva a abrir la selección.')
      vista = {
        id: randomUUID(),
        sesion,
        cedulas: new Set(rows.filter((r) => !r.tieneCuenta).map((r) => r.cedula)),
        vence: Date.now() + 15 * 60_000
      }
      return { id: vista.id, personas: rows }
    }
  )
  manejar(
    'usuarios:habilitar-lote',
    async (_e, id: unknown, seleccion: unknown): Promise<ResultadoHabilitacion> => {
      exigirAdministrador()
      const sesion = obtenerSesion()!
      const actual = vista
      if (!actual || actual.id !== id || actual.sesion !== sesion || Date.now() > actual.vence)
        throw new Error('La selección venció. Vuelva a consultar las personas.')
      if (procesando) throw new Error('Espere a que termine el lote actual.')
      if (
        !Array.isArray(seleccion) ||
        seleccion.length < 1 ||
        seleccion.length > 25 ||
        seleccion.some((c) => typeof c !== 'string' || !actual.cedulas.has(c)) ||
        new Set(seleccion).size !== seleccion.length
      ) {
        throw new Error('La selección no coincide con la lista revisada.')
      }
      procesando = true
      const cliente = await pool.connect().catch((err) => {
        procesando = false
        throw err
      })
      try {
        await cliente.query('BEGIN')
        await cliente.query("SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='60s'")
        if (obtenerSesion() !== sesion) throw new Error('La sesión cambió. Vuelva a entrar.')
        const { rows } = await cliente.query<{ cedula: string; creada: boolean }>(
          'SELECT * FROM habilitar_solicitantes_nuevos($1::text[])',
          [seleccion]
        )
        if (obtenerSesion() !== sesion) throw new Error('La sesión cambió. Vuelva a entrar.')
        await cliente.query('COMMIT')
        actual.vence = Date.now() + 15 * 60_000
        return {
          creadas: rows.filter((r) => r.creada).length,
          existentes: rows.filter((r) => !r.creada).length,
          noVigentes: seleccion.length - rows.length
        }
      } catch (err) {
        await cliente.query('ROLLBACK')
        throw err
      } finally {
        cliente.release()
        procesando = false
      }
    }
  )
}
