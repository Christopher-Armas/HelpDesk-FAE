import { app } from 'electron'
import { readFileSync } from 'fs'
import { join } from 'path'
import { Pool, type PoolConfig } from 'pg'

// Lee los datos de conexión desde config.json (raíz del proyecto)
const config = JSON.parse(readFileSync(join(app.getAppPath(), 'config.json'), 'utf-8'))

// También lo usa la conexión que escucha los avisos en tiempo real (avisos.ts)
export const configDb: PoolConfig = config.db

export const pool = new Pool(configDb)
