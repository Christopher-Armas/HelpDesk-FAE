const { Pool, Client } = require('pg')
const CANAL = 'prueba2_red'
function crearDb(config) {
  const pool = new Pool({ ...config, max: 3, connectionTimeoutMillis: 5000 })
  return {
    async listar() {
      const { rows } = await pool.query(
        `SELECT id, lpad(id::text, 3, '0') AS numero, problema, equipo, estado,
                creado_en, actualizado_en
         FROM prueba2.red_prueba ORDER BY id DESC LIMIT 100`
      )
      return rows
    },
    async registrar(problema, equipo) {
      const { rows } = await pool.query(
        'INSERT INTO prueba2.red_prueba (problema, equipo) VALUES ($1, $2) RETURNING id',
        [problema, equipo]
      )
      return rows[0].id
    },
    async cambiarEstado(id, estado) {
      const anteriores = { 'EN PROCESO': ['PENDIENTE'], ARCHIVADO: ['PENDIENTE', 'EN PROCESO'] }
      if (!anteriores[estado]) throw new Error(`Estado no válido: ${estado}`)
      const { rowCount } = await pool.query(
        'UPDATE prueba2.red_prueba SET estado = $2 WHERE id = $1 AND estado = ANY($3)',
        [id, estado, anteriores[estado]]
      )
      if (rowCount === 0) throw new Error('Otra PC ya cambió este ticket. Revise la lista.')
    },
    cerrar() {
      return pool.end()
    }
  }
}
function escucharAvisos(config, { alAvisar, alEstado }) {
  let cliente = null
  let detenido = false
  let temporizador = null
  async function conectar() {
    if (detenido) return
    cliente = new Client({ ...config, connectionTimeoutMillis: 5000 })
    cliente.on('notification', (msg) => alAvisar(JSON.parse(msg.payload)))
    cliente.on('error', reintentar)
    cliente.on('end', reintentar)
    try {
      await cliente.connect()
      await cliente.query(`LISTEN ${CANAL}`)
      alEstado({ conectado: true })
    } catch (err) {
      reintentar(err)
    }
  }
  function reintentar(err) {
    if (detenido || temporizador) return
    alEstado({ conectado: false, error: err?.message ?? 'Conexión cerrada' })
    cliente?.removeAllListeners()
    cliente?.end().catch(() => {})
    temporizador = setTimeout(() => {
      temporizador = null
      conectar()
    }, 3000)
  }
  conectar()
  return async function detener() {
    detenido = true
    clearTimeout(temporizador)
    cliente?.removeAllListeners()
    await cliente?.end().catch(() => {})
  }
}
module.exports = { crearDb, escucharAvisos, CANAL }
