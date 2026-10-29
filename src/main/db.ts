import { Pool, type PoolConfig } from 'pg'
import { datosConexion } from './configuracion'

// Datos de conexión de config.json, sección "db" (usuario helpdesk_app; la clave va cifrada, ver
// configuracion.ts). También los usa la conexión que escucha los avisos en tiempo real (avisos.ts).
// Si el servidor no responde en 5 segundos, se da por caído (en vez de esperar sin fin)
export const configDb: PoolConfig = { connectionTimeoutMillis: 5000, ...datosConexion() }

export const pool = new Pool(configDb)

// Si el servidor se apaga o se corta la red, una conexión libre del pool da error. Sin esto,
// ese error cerraría la app de golpe. La caída la detecta y la avisa conexion.ts.
pool.on('error', () => {})
