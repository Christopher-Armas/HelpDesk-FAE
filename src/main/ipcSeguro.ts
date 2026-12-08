import { ipcMain, type WebFrameMain } from 'electron'
import { is } from '@electron-toolkit/utils'
import { join } from 'path'
import { pathToFileURL } from 'url'
import { anotarError, esInesperado } from './registroErrores'
import { obtenerSesion } from './sesion'
import { revisarPermisoIpc } from './permisosIpc'
import { registrarActividad } from './actividad'
import { recortarAmbito, revisarAmbito } from './repartoTrabajo'
import { mensajeErrorConexion } from '../shared/erroresConexion'

// Revisa quien envia cada mensaje a la base (lista de seguridad de Electron, punto 17: "validar el
// remitente de todos los mensajes IPC"). Solo se atiende a la pantalla del HelpDesk, en su marco
// principal; cualquier otra pagina o marco se rechaza aunque llegue a cargarse en la ventana.

// Direccion de la pantalla del HelpDesk: el servidor de desarrollo o el index.html instalado
function direccionPropia(): string {
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) return process.env['ELECTRON_RENDERER_URL']
  return pathToFileURL(join(__dirname, '../renderer/index.html')).href
}

function esLaPantallaPropia(marco: WebFrameMain | null): boolean {
  if (!marco || marco.parent) return false
  const base = direccionPropia().replace(/\/$/, '')
  const url = marco.url
  // Las rutas de la app van despues de # (HashRouter): /#/altas, index.html#/consulta...
  return url === base || url.startsWith(`${base}/`) || url.startsWith(`${base}#`)
}

type Manejador = Parameters<typeof ipcMain.handle>[1]
type Oyente = Parameters<typeof ipcMain.on>[1]

// Igual que ipcMain.handle, pero rechaza lo que no viene de la pantalla del HelpDesk. Los errores
// inesperados quedan en el registro de errores de la PC (registroErrores.ts); los avisos para la
// persona ("La cedula no existe") no.
export function manejar(canal: string, funcion: Manejador): void {
  ipcMain.handle(canal, async (evento, ...datos) => {
    if (!esLaPantallaPropia(evento.senderFrame)) {
      throw new Error('Pedido rechazado: no viene de la pantalla del HelpDesk.')
    }
    try {
      const sesion = obtenerSesion()
      revisarPermisoIpc(canal, sesion)
      // El tecnico solo ve y atiende los tickets de su reparto (074)
      await revisarAmbito(canal, datos, sesion)
      const resultado = await recortarAmbito(canal, await funcion(evento, ...datos), sesion)
      // Quien hizo que (058): solo las acciones que cambian datos; no demora la respuesta
      void registrarActividad(canal, datos, resultado)
      return resultado
    } catch (err) {
      if (esInesperado(err)) anotarError(canal, err)
      const mensaje = mensajeErrorConexion(err)
      if (mensaje) throw new Error(mensaje)
      throw err
    }
  })
}

// Igual que ipcMain.on (mensajes sin respuesta), con la misma revision
export function escuchar(canal: string, funcion: Oyente): void {
  ipcMain.on(canal, (evento, ...datos) => {
    if (esLaPantallaPropia(evento.senderFrame)) funcion(evento, ...datos)
  })
}
