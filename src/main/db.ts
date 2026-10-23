import { app } from 'electron'
import { readFileSync } from 'fs'
import { join } from 'path'
import { Pool, type PoolConfig } from 'pg'

// Lee los datos de conexión desde config.json (raíz del proyecto)
const config = JSON.parse(readFileSync(join(app.getAppPath(), 'config.json'), 'utf-8'))

// También lo usa la conexión que escucha los avisos en tiempo real (avisos.ts)
// Si el servidor no responde en 5 segundos, se da por caído (en vez de esperar sin fin)
export const configDb: PoolConfig = { connectionTimeoutMillis: 5000, ...config.db }

export const pool = new Pool(configDb)

// Si el servidor se apaga o se corta la red, una conexión libre del pool da error. Sin esto,
// ese error cerraría la app de golpe. La caída la detecta y la avisa conexion.ts.
pool.on('error', () => {})
