import { pool } from '../db'

// Lo escrito sobre la hoja de trabajo que no tiene columna en tickets (079, 2026-12-09): repuestos,
// estado final, tipo de equipo, detalles... En la pantalla y en el PDF va en porTicket con la clave
// "x-<campo>-<id>"; en la base, por ticket como {campo: valor}.

const CLAVE = /^x-([a-zA-Z0-9]{1,40})-(\d+)$/

// Lo guardado de esos tickets, con las claves de porTicket. Sin la 079 en la base, nada.
export async function hojasGuardadas(ids: number[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {}
  const { rows } = await pool
    .query<{ ticket_id: number; datos: Record<string, string> }>(
      'SELECT ticket_id, datos FROM hoja_orden_datos WHERE ticket_id = ANY($1::int[])',
      [ids]
    )
    .catch(() => ({ rows: [] as { ticket_id: number; datos: Record<string, string> }[] }))
  const salida: Record<string, string> = {}
  for (const f of rows) {
    for (const [campo, valor] of Object.entries(f.datos ?? {})) {
      salida[`x-${campo}-${f.ticket_id}`] = String(valor)
    }
  }
  return salida
}

// Guarda lo de la hoja de un ticket: de porTicket toma solo las claves "x-" de ese ticket
export async function guardarHoja(
  id: number,
  porTicket: Record<string, unknown>,
  quien: string
): Promise<void> {
  const datos: Record<string, string> = {}
  for (const [clave, valor] of Object.entries(porTicket ?? {})) {
    const m = CLAVE.exec(clave)
    if (!m || Number(m[2]) !== id) continue
    const texto = String(valor ?? '').trim()
    if (texto) datos[m[1]] = texto.slice(0, 500)
  }
  await pool.query('SELECT guardar_hoja_orden($1, $2, $3)', [id, JSON.stringify(datos), quien])
}
