import { app } from 'electron'
import { readFileSync } from 'fs'
import { join } from 'path'
import { Pool } from 'pg'

// Lee los datos de conexión desde config.json (raíz del proyecto)
const config = JSON.parse(readFileSync(join(app.getAppPath(), 'config.json'), 'utf-8'))

export const pool = new Pool(config.db)
