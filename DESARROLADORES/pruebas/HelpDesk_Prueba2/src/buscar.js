const net = require('node:net')
const os = require('node:os')
const { Client } = require('pg')
const ADAPTADOR_VIRTUAL = /virtual|vmware|vbox|hyper-v|vethernet|wsl|docker|loopback|bluetooth/i
function redesLocales() {
  const redes = []
  for (const [nombre, direcciones] of Object.entries(os.networkInterfaces())) {
    for (const d of direcciones ?? []) {
      if (d.family !== 'IPv4' || d.internal) continue
      const base = d.address.split('.').slice(0, 3).join('.')
      if (redes.some((r) => r.base === base)) continue
      redes.push({ base, virtual: ADAPTADOR_VIRTUAL.test(nombre) })
    }
  }
  return redes.sort((a, b) => a.virtual - b.virtual).map((r) => r.base)
}
function puertoAbierto(host, puerto, milisegundos) {
  return new Promise((resolver) => {
    const socket = net.connect({ host, port: puerto })
    const terminar = (abierto) => {
      socket.destroy()
      resolver(abierto)
    }
    socket.setTimeout(milisegundos, () => terminar(false))
    socket.once('connect', () => terminar(true))
    socket.once('error', () => terminar(false))
  })
}
async function esElServidor(config, host) {
  const cliente = new Client({ ...config, host, connectionTimeoutMillis: 3000 })
  try {
    await cliente.connect()
    await cliente.query('SELECT 1 FROM prueba2.red_prueba LIMIT 0')
    return true
  } catch {
    return false
  } finally {
    await cliente.end().catch(() => {})
  }
}
async function buscarServidor(config, { alProgreso = () => {}, simultaneos = 64, espera = 500 } = {}) {
  const puerto = config.port ?? 5432
  const redes = redesLocales()
  const candidatos = [...new Set([
    config.host,
    '127.0.0.1',
    ...redes.flatMap((base) => Array.from({ length: 254 }, (_, i) => `${base}.${i + 1}`))
  ].filter(Boolean))]
  let siguiente = 0
  let encontrado = null
  async function trabajador() {
    while (!encontrado && siguiente < candidatos.length) {
      const host = candidatos[siguiente++]
      if (siguiente % 50 === 0) alProgreso({ revisados: siguiente, total: candidatos.length })
      if ((await puertoAbierto(host, puerto, espera)) && !encontrado && (await esElServidor(config, host))) {
        encontrado ??= host
      }
    }
  }
  alProgreso({ revisados: 0, total: candidatos.length, redes })
  await Promise.all(Array.from({ length: simultaneos }, trabajador))
  return encontrado
}
module.exports = { buscarServidor, redesLocales }
