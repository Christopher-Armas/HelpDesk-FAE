import { app, BrowserWindow, dialog, nativeImage, shell } from 'electron'
import { mkdirSync } from 'fs'
import { dirname, join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { problemaConfig, protegerClave, rutaConfig } from './configuracion'
import { registrarIpcPersonal } from './ipc/personal'
import { registrarIpcSesion } from './sesion'
import { registrarIpcTickets } from './ipc/tickets'
import { registrarIpcAtencion } from './ipc/atencion'
import { registrarIpcConsulta } from './ipc/consulta'
import { registrarIpcModificacion } from './ipc/modificacion'
import { registrarIpcBajas } from './ipc/bajas'
import { registrarIpcReportes } from './ipc/reportes'
import { registrarIpcEscalafon } from './ipc/escalafon'
import { registrarIpcUsuarios } from './ipc/usuarios'
import { registrarIpcEquipos } from './ipc/equipos'
import { registrarIpcRestaurar } from './restaurar'
import { obtenerImagen } from './datos/imagenes'
import { escucharAvisos } from './avisos'
import { iniciarTareasAutomaticas } from './automatico'
import { bloqueado, bloquearMenu, protegerVentana } from './bloqueos'
import { ajustarEscala } from './escala'
import { vigilarConexion } from './conexion'
import { escuchar, manejar } from './ipcSeguro'
import { anotar, iniciarRegistro } from './registroErrores'
import { registrarIpcRegistro } from './ipc/registro'
import { registrarIpcActualizador } from './actualizador'

// Ticket generado en Altas y todavía sin registrar (lo avisa la pantalla con su N.º, "001/2027")
let ticketEnCurso: string | null = null
escuchar('altas:en-curso', (_evento, numero: unknown) => {
  ticketEnCurso = typeof numero === 'string' ? numero.slice(0, 20) : null
})

// Botones propios de minimizar, maximizar y cerrar (BotonesVentana.tsx). Cerrar pasa por close(),
// así sigue preguntando si queda un ticket sin registrar.
escuchar('ventana:boton', (evento, accion: unknown) => {
  const ventana = BrowserWindow.fromWebContents(evento.sender)
  if (!ventana) return
  if (accion === 'minimizar') ventana.minimize()
  else if (accion === 'maximizar') {
    if (ventana.isMaximized()) ventana.unmaximize()
    else ventana.maximize()
  } else if (accion === 'cerrar') ventana.close()
})
manejar(
  'ventana:maximizada',
  (evento) => BrowserWindow.fromWebContents(evento.sender)?.isMaximized() ?? false
)

function createWindow(): void {
  // Create the browser window.
  // Abre maximizada; si se achica, no baja de 1024 x 700 para que las tablas no se desarmen
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    // Sin la barra de título de Windows: la barra, con el sello, el nombre y los botones de
    // minimizar, maximizar y cerrar, la dibuja la pantalla (.barra-titulo y BotonesVentana.tsx)
    titleBarStyle: 'hidden',
    // Sello de la FAE. Este es el de respaldo (viene dentro de la app); al abrir se cambia por el
    // de la base, que es el que se mantiene (migración 007)
    icon,
    // Seguridad (lista oficial de Electron): la pantalla corre aislada, sin acceso a Node ni a los
    // archivos; solo puede pedir cosas por window.api (preload) y cada pedido se revisa (ipcSeguro.ts)
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      // Instalado, sin herramientas de desarrollador (bloqueos.ts)
      devTools: !bloqueado
    }
  })

  // Bloquea teclas peligrosas, zoom, arrastrar archivos y reabre la pantalla si falla
  protegerVentana(mainWindow)
  // Mismo tamaño relativo en todas las PC, sea cual sea la resolución del monitor
  ajustarEscala(mainWindow)

  // El botón de maximizar cambia de dibujo según la ventana esté maximizada o no
  mainWindow.on('maximize', () => mainWindow.webContents.send('ventana:cambio', true))
  mainWindow.on('unmaximize', () => mainWindow.webContents.send('ventana:cambio', false))

  mainWindow.on('ready-to-show', () => {
    mainWindow.maximize()
    mainWindow.show()
  })

  // Icono de la ventana y la barra de tareas desde la base. Si no se puede leer, queda el de respaldo.
  obtenerImagen('icono_app')
    .then((imagen) => {
      const icono = imagen && nativeImage.createFromBuffer(imagen.datos)
      if (icono && !icono.isEmpty() && !mainWindow.isDestroyed()) mainWindow.setIcon(icono)
    })
    .catch(() => {})

  // Si queda un ticket generado sin registrar, pregunta antes de cerrar
  mainWindow.on('close', (evento) => {
    if (ticketEnCurso === null) return
    const numero = ticketEnCurso
    const respuesta = dialog.showMessageBoxSync(mainWindow, {
      type: 'warning',
      title: 'Ticket sin registrar',
      message: `Tiene el ticket N.º ${numero} sin registrar.`,
      detail: 'Si cierra ahora, ese número no se usará.',
      buttons: ['Volver al ticket', 'Cerrar de todas formas'],
      defaultId: 0,
      cancelId: 0
    })
    if (respuesta === 0) evento.preventDefault()
  })

  // La app no abre ventanas ni enlaces: cualquier intento se niega (antes, de la plantilla, abría
  // cualquier dirección en el navegador). Los archivos de Reportes se abren con reportes:abrir.
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
// Una sola ventana de la app por PC: si ya está abierta y se vuelve a abrir (doble clic impaciente),
// la segunda se cierra y se trae al frente la que ya estaba
const unicaInstancia = app.requestSingleInstanceLock()
if (!unicaInstancia) app.quit()
app.on('second-instance', () => {
  const ventana = BrowserWindow.getAllWindows()[0]
  if (!ventana) return
  if (ventana.isMinimized()) ventana.restore()
  ventana.show()
  ventana.focus()
})

app.whenReady().then(() => {
  if (!unicaInstancia) return

  // Registro de errores de esta PC: anota el inicio y atrapa lo que se escape (registroErrores.ts)
  iniciarRegistro()

  // Sin config.json (o dañado) no se puede trabajar: se dice qué pasa y dónde copiarlo, en vez de
  // cerrarse sin explicar (2026-11-19)
  const sinConfig = problemaConfig()
  if (sinConfig) {
    anotar('ERROR', 'configuración', sinConfig)
    const carpeta = dirname(rutaConfig())
    const eleccion = dialog.showMessageBoxSync({
      type: 'error',
      title: 'HelpDesk TI',
      message: 'Falta la configuración del HelpDesk',
      detail:
        `${sinConfig}\n\nPida a TICs el archivo config.json de esta oficina y cópielo en:\n` +
        `${carpeta}\n\nDespués vuelva a abrir el HelpDesk.`,
      buttons: ['Abrir la carpeta', 'Cerrar'],
      defaultId: 0,
      noLink: true
    })
    if (eleccion === 0) {
      mkdirSync(carpeta, { recursive: true })
      shell.openPath(carpeta)
    }
    app.quit()
    return
  }

  // Si la clave de la base está en texto plano en config.json, se cifra (configuracion.ts)
  protegerClave()

  // Identificador de la app en Windows (el mismo appId de electron-builder.yml)
  electronApp.setAppUserModelId('ec.fae.helpdesk')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Funciones que las pantallas llaman por IPC
  registrarIpcSesion()
  registrarIpcPersonal()
  registrarIpcTickets()
  registrarIpcAtencion()
  registrarIpcConsulta()
  registrarIpcModificacion()
  registrarIpcBajas()
  registrarIpcReportes()
  registrarIpcEscalafon()
  registrarIpcUsuarios()
  registrarIpcEquipos()
  registrarIpcRestaurar()
  registrarIpcRegistro()
  registrarIpcActualizador()

  // Instalado, sin el menú de Electron (Alt ya no muestra Archivo, Editar, Ver…)
  bloquearMenu()

  createWindow()

  // Avisos en tiempo real: Atención y la campana se actualizan solas
  escucharAvisos()

  // Avisa en pantalla si el servidor no responde y cuando vuelve
  vigilarConexion()

  // El sistema archiva solo los tickets vencidos (al abrir y cada 2 minutos)
  iniciarTareasAutomaticas()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
