import { app, shell, BrowserWindow, dialog, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { registrarIpcPersonal } from './ipc/personal'
import { registrarIpcTickets } from './ipc/tickets'
import { registrarIpcAtencion } from './ipc/atencion'
import { escucharAvisos } from './avisos'

// Ticket generado en Altas y todavía sin registrar (lo avisa la pantalla)
let ticketEnCurso: number | null = null
ipcMain.on('altas:en-curso', (_evento, numero: unknown) => {
  ticketEnCurso = typeof numero === 'number' ? numero : null
})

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
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.maximize()
    mainWindow.show()
  })

  // Si queda un ticket generado sin registrar, pregunta antes de cerrar
  mainWindow.on('close', (evento) => {
    if (ticketEnCurso === null) return
    const numero = String(ticketEnCurso).padStart(3, '0')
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

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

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
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Funciones que las pantallas llaman por IPC
  registrarIpcPersonal()
  registrarIpcTickets()
  registrarIpcAtencion()

  // Avisos en tiempo real: la lista de Atención se actualiza sola
  escucharAvisos()

  createWindow()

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
