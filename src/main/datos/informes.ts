import { pool } from '../db'
import { numeroInforme } from '../../shared/informeTecnico'
import type { InformeEmitido } from '../../shared/tipos'

// Numero de los informes tecnicos (migracion 046): la base lo aparta, seguido y sin repetirse
// entre PCs, desde 1 cada ano.

// Lo que se anota de cada informe en el registro (083)
export interface DetalleEmision {
  para: string
  firma: string
  equipos: string
  usuario: string
}

// Aparta el numero del informe y lo anota con su codigo, asunto, PC y el detalle. Devuelve el
// numero (1, 2...).
export async function emitirInforme(
  pc: string,
  anio: number,
  codigo: string,
  asunto: string,
  d: DetalleEmision
): Promise<number> {
  const { rows } = await pool.query<{ n: number }>(
    'SELECT emitir_informe_tecnico($1::smallint, $2, $3, $4, $5, $6, $7, $8) AS n',
    [anio, codigo, asunto, pc, d.para, d.firma, d.equipos, d.usuario]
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

// El numero que tendria el proximo informe del ano (solo para mostrarlo; no aparta nada)
export async function proximoInforme(anio: number): Promise<number> {
  const { rows } = await pool.query<{ n: number }>(
    'SELECT proximo_informe_tecnico($1::smallint) AS n',
    [anio]
  )
  return rows[0].n
}
