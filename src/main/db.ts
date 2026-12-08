import { Pool, type PoolConfig } from 'pg'
import { datosConexion } from './configuracion'
import { idDeEstaPc } from './identidadPc'

// Datos de conexion de config.json, seccion "db" (usuario helpdesk_app; la clave va cifrada, ver
// configuracion.ts). Tambien los usa la conexion que escucha los avisos en tiempo real (avisos.ts).
// Si el servidor no responde en 5 segundos, se da por caido (en vez de esperar sin fin)
export const configDb: PoolConfig = {
  connectionTimeoutMillis: 5000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10_000,
  // La base reconoce a esta PC en cada conexion: asi el ingreso rechaza a las bloqueadas (072)
  options: `-c helpdesk.cliente=${idDeEstaPc()}`,
  ...datosConexion()
}

export let pool = new Pool(configDb)

// Si el servidor se apaga o se corta la red, una conexion libre del pool da error. Sin esto,
// ese error cerraria la app de golpe. La caida la detecta y la avisa conexion.ts.
pool.on('error', () => {})

// Solo en la primera preparacion, antes de iniciar los canales y las tareas que usan la base.
export async function recargarConexionInicial(): Promise<void> {
  const datos = datosConexion()
  if (!datos.host || !datos.user || !datos.database) throw new Error('No se pudo preparar esta PC.')
  await pool.end()
  Object.assign(configDb, datos)
  pool = new Pool(configDb)
  pool.on('error', () => {})
}
