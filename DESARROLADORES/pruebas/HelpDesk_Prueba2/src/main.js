const { app, BrowserWindow, ipcMain, screen } = require('electron')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { crearDb, escucharAvisos } = require('./db')
const { buscarServidor } = require('./buscar')
const equipo = app.commandLine.getSwitchValue('equipo') || os.hostname()
const servidorForzado = app.commandLine.getSwitchValue('servidor')
if (app.commandLine.hasSwitch('equipo')) {
  app.setPath('userData', path.join(app.getPath('userData'), equipo))
}
const rutaJunto = path.join(process.env.PORTABLE_EXECUTABLE_DIR || path.join(__dirname, '..'), 'config.json')
const rutaGuardada = path.join(app.getPath('userData'), 'config.json')
const rutaIncluida = path.join(__dirname, 'config-incluida.json')
let db = null
let detenerAvisos = null
let configActual = null
let estado = { conectado: false, mensaje: 'Conectando…' }
let fallos = 0
let buscando = false
function leerConfig() {
  for (const ruta of [rutaJunto, rutaGuardada, rutaIncluida]) {
    if (fs.existsSync(ruta)) {
      const config = JSON.parse(fs.readFileSync(ruta, 'utf8')).db
      return servidorForzado ? { ...config, host: servidorForzado } : config
    }
  }
  throw new Error('No hay configuración: falta config.json')
}
function guardarHost(host) {
  const ruta = fs.existsSync(rutaJunto) ? rutaJunto : rutaGuardada
  const config = { db: { ...configActual, host } }
  try {
    fs.mkdirSync(path.dirname(ruta), { recursive: true })
    fs.writeFileSync(ruta, JSON.stringify(config, null, 2))
  } catch {
    fs.mkdirSync(path.dirname(rutaGuardada), { recursive: true })
    fs.writeFileSync(rutaGuardada, JSON.stringify(config, null, 2))
  }
}
function enviarATodas(canal, datos) {
  for (const ventana of BrowserWindow.getAllWindows()) ventana.webContents.send(canal, datos)
}
function publicarEstado(cambios) {
  estado = { ...estado, ...cambios, servidor: configActual?.host, buscando }
  enviarATodas('estado', estado)
}
async function conectar() {
  await detenerAvisos?.()
  await db?.cerrar().catch(() => {})
  db = null
  detenerAvisos = null
  fallos = 0
  try {
    configActual = leerConfig()
  } catch (err) {
    publicarEstado({ conectado: false, mensaje: err.message })
    return
  }
  if (!configActual.host) {
    buscar()
    return
  }
  db = crearDb(configActual)
  detenerAvisos = escucharAvisos(configActual, {
    alAvisar: (aviso) => enviarATodas('aviso', aviso),
    alEstado: ({ conectado, error }) => {
      fallos = conectado ? 0 : fallos + 1
      publicarEstado({ conectado, mensaje: conectado ? '' : error })
      if (!conectado && !servidorForzado && (fallos === 2 || fallos % 10 === 0)) buscar()
    }
  })
}
async function buscar() {
  if (buscando || !configActual) return
  buscando = true
  publicarEstado({ conectado: false, mensaje: 'Buscando el servidor en la red…' })
  let host = null
  try {
    host = await buscarServidor(configActual, {
      alProgreso: ({ revisados, total }) =>
        publicarEstado({ mensaje: `Buscando el servidor en la red… (${revisados} de ${total})` })
    })
  } finally {
    buscando = false
  }
  if (host) {
    guardarHost(host)
    await conectar()
  } else {
    publicarEstado({
      conectado: false,
      mensaje: 'No se encontró el servidor en la red. Se volverá a buscar en unos segundos.'
    })
    if (!detenerAvisos) setTimeout(buscar, 30000)
  }
}
function manejar(canal, funcion) {
  ipcMain.handle(canal, async (_evento, ...args) => {
    if (!db) throw new Error('Sin conexión a la base de datos.')
    return funcion(...args)
  })
}
manejar('listar', () => db.listar())
manejar('registrar', (problema) => db.registrar(String(problema).trim(), equipo))
manejar('cambiar-estado', (id, nuevo) => db.cambiarEstado(Number(id), String(nuevo)))
ipcMain.handle('info', () => ({ equipo, ...estado }))
ipcMain.handle('cambiar-servidor', async (_evento, host) => {
  guardarHost(String(host).trim())
  await conectar()
})
ipcMain.handle('buscar-servidor', () => buscar())
function posicion() {
  const lado = app.commandLine.getSwitchValue('lado')
  if (!lado) return { width: 900, height: 720 }
  const area = screen.getPrimaryDisplay().workArea
  const ancho = Math.floor(area.width / 2)
  return {
    x: area.x + (lado === 'derecha' ? ancho : 0),
    y: area.y,
    width: ancho,
    height: area.height
  }
}
function crearVentana() {
  const ventana = new BrowserWindow({
    ...posicion(),
    title: `HelpDesk Prueba2 - ${equipo}`,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true
    }
  })
  ventana.webContents.on('before-input-event', (evento, tecla) => {
    if (tecla.type === 'keyDown' && tecla.control && tecla.key.toLowerCase() === 'n') {
      evento.preventDefault()
      crearVentana()
    }
  })
  ventana.on('page-title-updated', (evento) => evento.preventDefault())
  ventana.loadFile(path.join(__dirname, 'index.html'))
}
app.whenReady().then(() => {
  conectar()
  crearVentana()
})
app.on('window-all-closed', async () => {
  await detenerAvisos?.()
  await db?.cerrar().catch(() => {})
  app.quit()
})
