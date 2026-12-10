import { pool } from '../db'
import type {
  CambioEscalafon,
  CargaEscalafon,
  EquipoLibreEscalafon,
  RecordatorioEscalafon,
  VistaPreviaEscalafon
} from '../../shared/tipos'
import type { FilaEscalafon } from '../../shared/escalafon'

// Actualizar escalafon (migracion 021). Las reglas las hace cumplir la base: aqui solo se llaman.

const vistaPrevia = async (carga: number): Promise<VistaPreviaEscalafon> =>
  (await pool.query<{ r: VistaPreviaEscalafon }>('SELECT vista_previa_escalafon($1) AS r', [carga]))
    .rows[0].r

// Carga el Excel ya revisado en la tabla de paso (no toca personal) y devuelve la vista previa
export async function prepararCarga(
  archivo: string,
  filas: FilaEscalafon[],
  filasConError: number,
  administrador: string,
  pc: string
): Promise<VistaPreviaEscalafon> {
  const { rows } = await pool.query<{ carga: number }>(
    'SELECT preparar_escalafon($1, $2, $3, $4, $5) AS carga',
    [archivo, JSON.stringify(filas), filasConError, administrador, pc]
  )
  return vistaPrevia(rows[0].carga)
}

// Quien entra, cambia, se reactiva, deja de estar vigente o se elimina con esta carga
export async function cambiosDeCarga(carga: number): Promise<CambioEscalafon[]> {
  const { rows } = await pool.query<CambioEscalafon>(
    `SELECT cedula, nombres, accion, detalle FROM clasificar_escalafon($1)
     WHERE accion <> 'SIN CAMBIOS' ORDER BY accion, nombres`,
    [carga]
  )
  return rows
}

// Aplica todo o nada; devuelve el resumen de lo que se hizo
export async function aplicarCarga(
  carga: number,
  confirmarPocos: boolean
): Promise<VistaPreviaEscalafon> {
  const { rows } = await pool.query<{ r: VistaPreviaEscalafon }>(
    'SELECT aplicar_escalafon($1, $2) AS r',
    [carga, confirmarPocos]
  )
  return rows[0].r
}

// Equipos que quedan sin responsable (081): antes de aplicar, los que se van a liberar; despues, los
// que se liberaron
export async function equiposLibres(carga: number): Promise<EquipoLibreEscalafon[]> {
  const { rows } = await pool.query<EquipoLibreEscalafon>(
    `SELECT equipo_id AS "equipoId", equipo, tipo, reparto, cedula, persona, motivo
     FROM equipos_que_quedan_libres($1)`,
    [carga]
  )
  return rows
}

// Nombres de la base para las filas con error que no traen nombre en el archivo
export async function nombresDeCedulas(cedulas: string[]): Promise<Map<string, string>> {
  if (cedulas.length === 0) return new Map()
  const { rows } = await pool.query<{ cedula: string; nombres: string }>(
    'SELECT cedula, nombres FROM personal WHERE cedula = ANY($1)',
    [cedulas]
  )
  return new Map(rows.map((f) => [f.cedula, f.nombres]))
}

export async function descartarCarga(carga: number): Promise<void> {
  await pool.query('SELECT descartar_escalafon($1)', [carga])
}

// Cargas aplicadas, de la mas nueva a la mas antigua
export async function listarCargas(): Promise<CargaEscalafon[]> {
  const { rows } = await pool.query(
    `SELECT id, archivo, administrador, aplicada_en, filas_validas, filas_con_error, nuevos,
            actualizados, reactivados, pasivos, eliminados
     FROM cargas_escalafon WHERE aplicada_en IS NOT NULL ORDER BY aplicada_en DESC, id DESC`
  )
  return rows.map((f) => ({
    id: f.id,
    archivo: f.archivo,
    administrador: f.administrador,
    aplicadaEn: f.aplicada_en.toISOString(),
    filasValidas: f.filas_validas,
    filasConError: f.filas_con_error,
    nuevos: f.nuevos,
    actualizados: f.actualizados,
    reactivados: f.reactivados,
    noVigentes: f.pasivos,
    eliminados: f.eliminados
  }))
}

export async function detalleDeCarga(carga: number): Promise<CambioEscalafon[]> {
  const { rows } = await pool.query<CambioEscalafon>(
    `SELECT cedula, nombres, accion, detalle FROM cargas_escalafon_detalle
     WHERE carga_id = $1 ORDER BY accion, nombres`,
    [carga]
  )
  return rows
}

// Toca actualizar si pasaron mas meses de los configurados desde la ultima carga aplicada
export async function recordatorio(): Promise<RecordatorioEscalafon> {
  const { rows } = await pool.query<{ ultima: Date | null; meses: number; toca: boolean }>(
    `SELECT u.ultima, m.meses,
            u.ultima IS NULL OR u.ultima + make_interval(months => m.meses) < now() AS toca
     FROM (SELECT max(aplicada_en) AS ultima FROM cargas_escalafon) u,
          (SELECT valor::int AS meses FROM configuracion
           WHERE clave = 'meses_actualizar_escalafon') m`
  )
  const f = rows[0]
  return { ultima: f.ultima ? f.ultima.toISOString() : null, meses: f.meses, toca: f.toca }
}
