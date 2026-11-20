import { pool } from '../db'

// Numero de los informes tecnicos (migracion 046): la base lo aparta, seguido y sin repetirse
// entre PCs, desde 1 cada ano.

// Aparta el numero del informe y lo anota con su codigo, asunto y PC. Devuelve el numero (1, 2...).
export async function emitirInforme(
  pc: string,
  anio: number,
  codigo: string,
  asunto: string
): Promise<number> {
  const { rows } = await pool.query<{ n: number }>(
    'SELECT emitir_informe_tecnico($1::smallint, $2, $3, $4) AS n',
    [anio, codigo, asunto, pc]
  )
  return rows[0].n
}

// El numero que tendria el proximo informe del ano (solo para mostrarlo; no aparta nada)
export async function proximoInforme(anio: number): Promise<number> {
  const { rows } = await pool.query<{ n: number }>(
    'SELECT proximo_informe_tecnico($1::smallint) AS n',
    [anio]
  )
  return rows[0].n
}
