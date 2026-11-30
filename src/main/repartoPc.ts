import { app } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { pool } from './db'
import { manejar } from './ipcSeguro'

// Reparto del TICs de esta PC (2026-11-30, como pidio el ingeniero de TICs): se elige al entrar
// ("¿En que reparto esta?") y queda recordado en esta PC. Los tickets de Altas sacan su N.º del
// contador de ese reparto (063), sin importar el reparto de la persona. El portal de solicitantes
// usa el de la persona, porque ahi no hay TICs.

const ruta = (): string => join(app.getPath('userData'), 'reparto-pc.json')

export function leerRepartoPc(): number | null {
  try {
    if (!existsSync(ruta())) return null
    const id = Number(JSON.parse(readFileSync(ruta(), 'utf8')).repartoId)
    return Number.isInteger(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

export function registrarIpcRepartoPc(): void {
  // Antes de entrar (pantalla de ingreso): permitido en permisosIpc.ts
  manejar('reparto-pc:obtener', (): number | null => leerRepartoPc())
  manejar('reparto-pc:guardar', async (_e, reparto: unknown): Promise<number> => {
    const id = Number(reparto)
    if (!Number.isInteger(id) || id <= 0) throw new Error('Elija el reparto.')
    const { rows } = await pool.query('SELECT 1 FROM repartos WHERE id = $1', [id])
    if (rows.length === 0) throw new Error('Ese reparto no existe.')
    writeFileSync(ruta(), JSON.stringify({ repartoId: id }) + '\n')
    return id
  })
}
