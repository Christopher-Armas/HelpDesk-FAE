import { Pool, type PoolConfig } from 'pg'
import { datosConexion } from './configuracion'

// Datos de conexion de config.json, seccion "db" (usuario helpdesk_app; la clave va cifrada, ver
// configuracion.ts). Tambien los usa la conexion que escucha los avisos en tiempo real (avisos.ts).
// Si el servidor no responde en 5 segundos, se da por caido (en vez de esperar sin fin)
export const configDb: PoolConfig = { connectionTimeoutMillis: 5000, ...datosConexion() }

export const pool = new Pool(configDb)

// Si el servidor se apaga o se corta la red, una conexion libre del pool da error. Sin esto,
// ese error cerraria la app de golpe. La caida la detecta y la avisa conexion.ts.
pool.on('error', () => {})
