import { pool } from '../db'
import type { ControlNumeracion } from '../../shared/tipos'

// Control de numeracion por reparto (2026-11-30, para auditorias): de cada reparto y ano, el ultimo
// N.o dado, cuantos son tickets registrados y cuantos quedaron reservados sin usar (se pulso
// "Generar ticket" y no se registro). Si falta alguno que no sea ni ticket ni reserva, se cuenta
// como "sin explicacion" (no deberia pasar). Solo lee tickets y ticket_reservas.
export async function controlNumeracion(anio: number): Promise<ControlNumeracion> {
  const resumen = await pool.query<{
    sigla: string
    anio: number
    ultimo: number
    registrados: string
    sin_usar: string
  }>(
    `WITH numeros AS (
       SELECT reparto_id, anio, numero AS n, true AS registrado FROM tickets WHERE anio = $1
       UNION ALL
       SELECT reparto_id, anio, numero_anual, false FROM ticket_reservas
       WHERE anio = $1 AND NOT usado
     )
     SELECT rp.nombre AS sigla, x.anio, max(x.n) AS ultimo,
            count(*) FILTER (WHERE x.registrado) AS registrados,
            count(*) FILTER (WHERE NOT x.registrado) AS sin_usar
     FROM numeros x JOIN repartos rp ON rp.id = x.reparto_id
     GROUP BY rp.nombre, x.anio
     ORDER BY rp.nombre`,
    [anio]
  )
  const sinUsar = await pool.query<{
    sigla: string
    anio: number
    numero: number
    pc: string
    reservado_en: Date
  }>(
    `SELECT rp.nombre AS sigla, r.anio, r.numero_anual AS numero, r.pc, r.reservado_en
     FROM ticket_reservas r JOIN repartos rp ON rp.id = r.reparto_id
     WHERE r.anio = $1 AND NOT r.usado
     ORDER BY rp.nombre, r.numero_anual`,
    [anio]
  )
  return {
    anio,
    repartos: resumen.rows.map((f) => {
      const registrados = Number(f.registrados)
      const sinUsar = Number(f.sin_usar)
      return {
        sigla: f.sigla,
        ultimo: f.ultimo,
        registrados,
        sinUsar,
        sinExplicacion: Math.max(0, f.ultimo - registrados - sinUsar)
      }
    }),
    sinUsar: sinUsar.rows.map((f) => ({
      sigla: f.sigla,
      anio: f.anio,
      numero: f.numero,
      pc: f.pc,
      reservadoEn: f.reservado_en.toISOString()
    }))
  }
}
