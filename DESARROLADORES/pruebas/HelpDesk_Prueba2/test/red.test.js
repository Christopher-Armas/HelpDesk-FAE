const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { Client } = require('pg')
const { crearDb, escucharAvisos } = require('../src/db')
const { buscarServidor } = require('../src/buscar')
const leer = (ruta) => JSON.parse(fs.readFileSync(path.join(__dirname, ruta), 'utf8')).db
const configApp = leer('../config.json')
const configAdmin = leer('../../../config.json')
const EQUIPO = 'PRUEBA-AUTOMATICA'
let db
before(() => {
  db = crearDb(configApp)
})
after(async () => {
  await db.cerrar()
  const admin = new Client(configAdmin)
  await admin.connect()
  await admin.query('DELETE FROM prueba2.red_prueba WHERE equipo = $1', [EQUIPO])
  const { rows } = await admin.query('SELECT coalesce(max(id), 0) + 1 AS siguiente FROM prueba2.red_prueba')
  await admin.query(`ALTER TABLE prueba2.red_prueba ALTER COLUMN id RESTART WITH ${rows[0].siguiente}`)
  await admin.end()
})
test('50 tickets a la vez no repiten número', async () => {
  const ids = await Promise.all(Array.from({ length: 50 }, () => db.registrar('Prueba', EQUIPO)))
  assert.equal(new Set(ids).size, 50)
})
test('el aviso llega a otra conexión con el nombre de la PC', async () => {
  let detener
  const aviso = await new Promise((resolver, rechazar) => {
    const limite = setTimeout(() => rechazar(new Error('No llegó el aviso en 5 s')), 5000)
    detener = escucharAvisos(configApp, {
      alAvisar: (a) => {
        clearTimeout(limite)
        resolver(a)
      },
      alEstado: (e) => e.conectado && db.registrar('Prueba', EQUIPO)
    })
  })
  await detener()
  assert.equal(aviso.equipo, EQUIPO)
})
test('estados: pendiente → en proceso → archivado, y no retrocede', async () => {
  const id = await db.registrar('Prueba', EQUIPO)
  const estadoDe = async () => (await db.listar()).find((t) => t.id === id).estado
  assert.equal(await estadoDe(), 'PENDIENTE')
  await db.cambiarEstado(id, 'EN PROCESO')
  assert.equal(await estadoDe(), 'EN PROCESO')
  await db.cambiarEstado(id, 'ARCHIVADO')
  assert.equal(await estadoDe(), 'ARCHIVADO')
  await assert.rejects(db.cambiarEstado(id, 'EN PROCESO'), /Otra PC ya cambió/)
  await assert.rejects(db.cambiarEstado(id, 'BORRADO'), /Estado no válido/)
})
test('con una IP equivocada, la búsqueda encuentra el servidor', async () => {
  const host = await buscarServidor({ ...configApp, host: '192.168.0.250' })
  assert.ok(host, 'no encontró ningún servidor')
  assert.notEqual(host, '192.168.0.250')
})
test('no acepta un problema vacío', async () => {
  await assert.rejects(db.registrar('   ', EQUIPO), /red_prueba_problema_check/)
})
test('helpdesk_app no puede borrar', async () => {
  const cliente = new Client(configApp)
  await cliente.connect()
  try {
    await assert.rejects(cliente.query('DELETE FROM prueba2.red_prueba'), /permiso denegado|permission denied/)
  } finally {
    await cliente.end()
  }
})
