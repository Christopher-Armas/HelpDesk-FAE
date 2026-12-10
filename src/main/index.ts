import { app, BrowserWindow, dialog, nativeImage } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { problemaConfig, protegerClave } from './configuracion'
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
import { registrarIpcActividad } from './actividad'
import { registrarIpcFirmasOrden } from './firmasOrden'
import { registrarIpcEncerar } from './encerar'
import { registrarIpcSolicitudes } from './ipc/solicitudes'
import { registrarIpcHabilitacionSolicitantes } from './ipc/habilitacionSolicitantes'
import { registrarIpcEquipos } from './ipc/equipos'
import { registrarIpcRastreo } from './ipc/rastreoEquipos'
import { registrarIpcPases } from './ipc/pases'
import { registrarIpcRestaurar } from './restaurar'
import { obtenerImagen } from './datos/imagenes'
import { escucharAvisos } from './avisos'
import { iniciarTareasAutomaticas } from './automatico'
import { bloqueado, bloquearMenu, protegerVentana } from './bloqueos'
import { ajustarEscala } from './escala'
import { vigilarConexion } from './conexion'
import { iniciarPresencia } from './conexiones'
import { escuchar, manejar } from './ipcSeguro'
import { anotar, anotarError, iniciarRegistro } from './registroErrores'
import { registrarIpcRegistro } from './ipc/registro'
import { registrarIpcConfiguracion } from './configuracionInicial'
import { registrarIpcPrepararServidor } from './prepararServidor'
import { registrarInicioAutomatico } from './inicioCliente'
import { registrarServidorAutomatico } from './inicioServidor'
import { recargarConexionInicial } from './db'
import { adoptarSesionInicial } from './sesion'

// Ticket generado en Altas y todavia sin registrar (lo avisa la pantalla con su N.º, "001/2027")
let ticketEnCurso: string | null = null
escuchar('altas:en-curso', (_evento, numero: unknown) => {
  ticketEnCurso = typeof numero === 'string' ? numero.slice(0, 20) : null
})

// Trabajo a medias de otra pantalla (escalafon revisado sin aplicar): su aviso para cerrar
let trabajoPendiente: string | null = null
escuchar('pantalla:pendiente', (_evento, texto: unknown) => {
  trabajoPendiente = typeof texto === 'string' ? texto.slice(0, 200) : null
})

// Botones propios de minimizar, maximizar y cerrar (BotonesVentana.tsx). Cerrar pasa por close(),
// asi sigue preguntando si queda un ticket sin registrar.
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
    // Sin la barra de titulo de Windows: la barra, con el sello, el nombre y los botones de
    // minimizar, maximizar y cerrar, la dibuja la pantalla (.barra-titulo y BotonesVentana.tsx)
    titleBarStyle: 'hidden',
    // Sello de la FAE. Este es el de respaldo (viene dentro de la app); al abrir se cambia por el
    // de la base, que es el que se mantiene (migracion 007)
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
  // Mismo tamano relativo en todas las PC, sea cual sea la resolucion del monitor
  ajustarEscala(mainWindow)

  // El boton de maximizar cambia de dibujo segun la ventana este maximizada o no
  mainWindow.on('maximize', () => mainWindow.webContents.send('ventana:cambio', true))
  mainWindow.on('unmaximize', () => mainWindow.webContents.send('ventana:cambio', false))

  mainWindow.on('ready-to-show', () => {
    mainWindow.maximize()
    mainWindow.show()
  })

  // Icono de la ventana y la barra de tareas desde la base. Si no se puede leer, queda el de respaldo.
  if (!problemaConfig())
    obtenerImagen('icono_app')
      .then((imagen) => {
        const icono = imagen && nativeImage.createFromBuffer(imagen.datos)
        if (icono && !icono.isEmpty() && !mainWindow.isDestroyed()) mainWindow.setIcon(icono)
      })
      .catch(() => {})

  // Si queda un ticket generado sin registrar, pregunta antes de cerrar
  mainWindow.on('close', (evento) => {
    if (ticketEnCurso === null && trabajoPendiente !== null) {
      const salir = dialog.showMessageBoxSync(mainWindow, {
        type: 'warning',
        title: 'Cambios sin aplicar',
        message: trabajoPendiente,
        detail: 'Si cierra ahora, no se guarda nada y tendrá que volver a elegir el archivo.',
        buttons: ['Cancelar', 'Cerrar sin aplicar'],
        defaultId: 0,
        cancelId: 0
      })
      if (salir === 0) evento.preventDefault()
      return
    }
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

  // La app no abre ventanas ni enlaces: cualquier intento se niega (antes, de la plantilla, abria
  // cualquier direccion en el navegador). Los archivos de Reportes se abren con reportes:abrir.
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    void mainWindow
      .loadURL(process.env['ELECTRON_RENDERER_URL'])
      .catch((err) => anotarError('abrir pantalla', err))
  } else {
    void mainWindow
      .loadFile(join(__dirname, '../renderer/index.html'))
      .catch((err) => anotarError('abrir pantalla', err))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
// Una sola ventana de la app por PC: si ya esta abierta y se vuelve a abrir (doble clic impaciente),
// la segunda se cierra y se trae al frente la que ya estaba
let sistemaIniciado = false
function iniciarSistema(): void {
  if (sistemaIniciado) return
  sistemaIniciado = true
  protegerClave()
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
  registrarIpcActividad()
  registrarIpcFirmasOrden()
  registrarIpcEncerar()
  registrarIpcSolicitudes()
  registrarIpcHabilitacionSolicitantes()
  registrarIpcEquipos()
  registrarIpcRastreo()
  registrarIpcPases()
  registrarIpcRestaurar()
  registrarIpcRegistro()
  registrarServidorAutomatico()
  escucharAvisos()
  vigilarConexion()
  iniciarPresencia()
  iniciarTareasAutomaticas()
}

const unicaInstancia = app.requestSingleInstanceLock()
if (!unicaInstancia) app.quit()
app.on('second-instance', () => {
  const ventana = BrowserWindow.getAllWindows()[0]
  if (!ventana) return
  if (ventana.isMinimized()) ventana.restore()
  ventana.show()
  ventana.focus()
})

void app
  .whenReady()
  .then(() => {
    if (!unicaInstancia) return

    // Registro de errores de esta PC: anota el inicio y atrapa lo que se escape (registroErrores.ts)
    iniciarRegistro()

    // Sin configuracion se busca el servidor y se pide solo la cuenta habitual.
    // La preparacion manual del equipo principal queda disponible con --preparar-servidor.
    registrarIpcConfiguracion()
    registrarIpcPrepararServidor()
    registrarInicioAutomatico(async (sesion) => {
      await recargarConexionInicial()
      adoptarSesionInicial(sesion)
      iniciarSistema()
    })
    const sinConfig = problemaConfig()
    if (sinConfig) {
      anotar(
        'AVISO',
        'configuración',
        `${sinConfig} Se abre el ingreso con descubrimiento automático.`
      )
      bloquearMenu()
      createWindow()
      return
    }

    // Identificador de la app en Windows (el mismo appId de electron-builder.yml)
    electronApp.setAppUserModelId('ec.fae.helpdesk')

    // Default open or close DevTools by F12 in development
    // and ignore CommandOrControl + R in production.
    // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    // Funciones que las pantallas llaman por IPC
    iniciarSistema()

    // Instalado, sin el menu de Electron (Alt ya no muestra Archivo, Editar, Ver…)
    bloquearMenu()

    createWindow()

    app.on('activate', function () {
      // On macOS it's common to re-create a window in the app when the
      // dock icon is clicked and there are no other windows open.
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
  .catch((err) => {
    anotarError('inicio', err)
    app.quit()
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
