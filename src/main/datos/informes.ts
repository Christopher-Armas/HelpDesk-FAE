import { pool } from '../db'
import { numeroInforme } from '../../shared/informeTecnico'
import type { InformeEmitido, Sesion, SiglasInforme, SiglasPropias } from '../../shared/tipos'
import { repartoDeSesion } from '../repartoTrabajo'

// Numero de los informes tecnicos (migracion 046): la base lo aparta, seguido y sin repetirse
// entre PCs. Desde la 084 las siglas se escriben en la hoja y cada sigla lleva su numeracion desde
// 1 cada ano: sin informes con esas siglas empieza en 1, si hay sigue la secuencia.

// Siglas que salen solas en la hoja: las del reparto de trabajo de quien lo hace (076 y 084)
export async function siglasPropias(sesion: Sesion | null): Promise<SiglasPropias> {
  const reparto = await repartoDeSesion(sesion)
  if (!reparto) return { repartoId: null, reparto: null, siglas: null }
  const { rows } = await pool.query<{ siglas: string | null }>(
    'SELECT siglas_informe AS siglas FROM repartos WHERE id = $1',
    [reparto.id]
  )
  return { repartoId: reparto.id, reparto: reparto.sigla, siglas: rows[0]?.siglas ?? null }
}

// Siglas de todos los repartos, para Administracion > Siglas del informe
export async function listarSiglasInforme(): Promise<SiglasInforme[]> {
  const { rows } = await pool.query<SiglasInforme>(
    'SELECT id, nombre AS reparto, siglas_informe AS siglas FROM repartos ORDER BY nombre'
  )
  return rows
}

// Guarda o quita (vacio) las siglas de un reparto. Devuelve las que quedaron.
export async function guardarSiglasInforme(
  reparto: number,
  siglas: string
): Promise<string | null> {
  const { rows } = await pool.query<{ s: string | null }>(
    'SELECT guardar_siglas_informe($1, $2) AS s',
    [reparto, siglas]
  )
  return rows[0].s
}

// Lo que se anota de cada informe en el registro (083)
export interface DetalleEmision {
  para: string
  firma: string
  equipos: string
  usuario: string
}

// Aparta el numero siguiente de esas siglas y anota el informe con su asunto, PC, el reparto de
// quien lo hace y el detalle. Devuelve el numero (1, 2...).
export async function emitirInforme(
  siglas: string,
  reparto: number | null,
  pc: string,
  anio: number,
  asunto: string,
  d: DetalleEmision
): Promise<number> {
  const { rows } = await pool.query<{ n: number }>(
    'SELECT emitir_informe_siglas($1, $2::smallint, $3, $4, $5, $6, $7, $8, $9) AS n',
    [siglas, anio, asunto, pc, d.para, d.firma, d.equipos, d.usuario, reparto]
  )
  return rows[0].n
}

// Registro de informes: los emitidos, del mas nuevo al mas antiguo
export async function informesEmitidos(): Promise<InformeEmitido[]> {
  const { rows } = await pool.query<{
    id: number
    anio: number
    numero: number
    codigo: string
    asunto: string
    para: string | null
    firma: string | null
    equipos: string | null
    usuario: string | null
    pc: string
    creado_en: Date
  }>(
    `SELECT id, anio, numero, codigo, asunto, para, firma, equipos, usuario, pc, creado_en
     FROM informes_tecnicos ORDER BY creado_en DESC, id DESC`
  )
  return rows.map((f) => ({
    id: f.id,
    numero: numeroInforme(f.codigo, f.anio, f.numero),
    fecha: f.creado_en.toISOString(),
    asunto: f.asunto,
    para: f.para,
    firma: f.firma,
    equipos: f.equipos,
    usuario: f.usuario,
    pc: f.pc
  }))
}

// El numero que tendria el proximo informe con esas siglas en el ano (solo para mostrarlo; no
// aparta nada)
export async function proximoInforme(siglas: string, anio: number): Promise<number> {
  const { rows } = await pool.query<{ n: number }>(
    'SELECT proximo_informe_siglas($1, $2::smallint) AS n',
    [siglas, anio]
  )
  return rows[0].n
}
