import { pool } from '../db'
import { equiposPorIds } from './equipos'
import type {
  CargaAnterior,
  EntregaPase,
  Pase,
  PaseNuevo,
  ResultadoDeshacer,
  RevisionDeshacer
} from '../../shared/pases'

// Pases (075) y deshacer una carga (074). Con la base sin actualizar, la pantalla lo dice en vez de
// mostrar un error de PostgreSQL.
async function existe(funcion: string): Promise<boolean> {
  const { rows } = await pool.query<{ listo: boolean }>(
    'SELECT to_regprocedure($1) IS NOT NULL AS listo',
    [funcion]
  )
  return rows[0].listo
}

async function exigirPases(): Promise<void> {
  if (!(await existe('completar_pase(integer,text,text)')))
    throw new Error(
      'Falta actualizar la base de datos para usar los pases (075_pases). Avise a quien administra el servidor.'
    )
}

// Los que estan en tramite, y los completados con equipos por entregar, van primero
export async function listarPases(): Promise<Pase[]> {
  await exigirPases()
  const { rows } = await pool.query(
    `SELECT s.id, s.cedula, s.persona, o.nombre AS origen, d.nombre AS destino,
            to_char(s.fecha, 'YYYY-MM-DD') AS fecha, s.documento, s.observacion, s.estado,
            s.registrado_por, s.creado_en, s.cerrado_en, s.cerrado_por, s.motivo_cierre,
            coalesce(p.vigente, false) AS vigente,
            ARRAY(SELECT e.id FROM equipos e
                  WHERE e.responsable_cedula = s.cedula AND e.estado = 'ACTIVO'
                    AND e.propiedad = 'INSTITUCIONAL' AND e.reparto_id <> s.destino_id
                    AND (s.estado = 'EN TRÁMITE'
                         OR (s.estado = 'COMPLETADO' AND p.reparto_id = s.destino_id
                             AND s.id = (SELECT max(u.id) FROM pases u WHERE u.cedula = s.cedula)))
                  ORDER BY e.id) AS pendientes
     FROM pases s
     JOIN repartos o ON o.id = s.origen_id
     JOIN repartos d ON d.id = s.destino_id
     LEFT JOIN personal p ON p.cedula = s.cedula
     ORDER BY (s.estado = 'EN TRÁMITE') DESC, s.fecha DESC, s.id DESC LIMIT 1000`
  )
  const ids = [...new Set(rows.flatMap((f) => f.pendientes as number[]))]
  const equipos = new Map((ids.length ? await equiposPorIds(ids) : []).map((e) => [e.id, e]))
  return rows.map((f) => ({
    id: f.id,
    cedula: f.cedula,
    persona: f.persona,
    origen: f.origen,
    destino: f.destino,
    fecha: f.fecha,
    documento: f.documento,
    observacion: f.observacion,
    estado: f.estado,
    registradoPor: f.registrado_por,
    creadoEn: f.creado_en.toISOString(),
    cerradoEn: f.cerrado_en?.toISOString() ?? null,
    cerradoPor: f.cerrado_por,
    motivoCierre: f.motivo_cierre,
    vigente: f.vigente,
    pendientes: (f.pendientes as number[]).flatMap((id) => equipos.get(id) ?? [])
  }))
}

// Devuelve los numeros de los movimientos (los de las actas)
export async function registrarPase(p: PaseNuevo, usuario: string, pc: string): Promise<number[]> {
  await exigirPases()
  const { rows } = await pool.query<{ v: { movimientos: number[] } }>(
    'SELECT registrar_pase($1, $2, $3, $4, $5, $6, $7, $8) AS v',
    [
      p.cedula,
      p.destinoId,
      p.fecha,
      p.documento,
      p.observacion,
      JSON.stringify(p.equipos),
      usuario,
      pc
    ]
  )
  return rows[0].v.movimientos
}

export async function entregarEquiposPase(
  pase: number,
  equipos: EntregaPase[],
  usuario: string,
  pc: string
): Promise<number[]> {
  const { rows } = await pool.query<{ m: number[] }>(
    'SELECT entregar_equipos_pase($1, $2, $3, $4) AS m',
    [pase, JSON.stringify(equipos), usuario, pc]
  )
  return rows[0].m
}

export async function completarPase(pase: number, usuario: string, pc: string): Promise<void> {
  await pool.query('SELECT completar_pase($1, $2, $3)', [pase, usuario, pc])
}

export async function anularPase(pase: number, motivo: string, usuario: string): Promise<void> {
  await pool.query('SELECT anular_pase($1, $2, $3)', [pase, motivo, usuario])
}

// null: la base todavia no tiene la 074
export async function cargasAnteriores(): Promise<CargaAnterior[] | null> {
  if (!(await existe('deshacer_carga(integer,text,text,text)'))) return null
  const { rows } = await pool.query(
    `SELECT c.*, r.nombre AS reparto FROM cargas_inventario c JOIN repartos r ON r.id = c.reparto_id
     WHERE c.aplicada_en IS NOT NULL ORDER BY c.aplicada_en DESC, c.id DESC LIMIT 50`
  )
  return rows.map((f) => ({
    id: f.id,
    archivo: f.archivo,
    reparto: f.reparto,
    administrador: f.administrador,
    aplicadaEn: f.aplicada_en.toISOString(),
    nuevos: f.nuevos ?? 0,
    actualizados: f.actualizados ?? 0,
    sePuede: f.personas !== null && f.deshecha_en === null,
    deshechaEn: f.deshecha_en?.toISOString() ?? null,
    deshechaPor: f.deshecha_por,
    deshechaMotivo: f.deshecha_motivo
  }))
}

export async function revisarDeshacer(carga: number): Promise<RevisionDeshacer> {
  const { rows } = await pool.query<{ equipo: string; accion: string; motivo: string }>(
    'SELECT equipo, accion, motivo FROM revisar_deshacer_carga($1) ORDER BY equipo_id',
    [carga]
  )
  return {
    quitar: rows.filter((f) => f.accion === 'QUITAR').length,
    devolver: rows.filter((f) => f.accion === 'DEVOLVER').length,
    conservar: rows
      .filter((f) => f.accion === 'CONSERVAR')
      .map(({ equipo, motivo }) => ({ equipo, motivo }))
  }
}

export async function deshacerCarga(
  carga: number,
  motivo: string,
  usuario: string,
  pc: string
): Promise<ResultadoDeshacer> {
  const { rows } = await pool.query<{ v: ResultadoDeshacer }>(
    'SELECT deshacer_carga($1, $2, $3, $4) AS v',
    [carga, motivo, usuario, pc]
  )
  return rows[0].v
}
