import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { Categoria, Persona, TicketRegistrado } from '../shared/tipos'

// Funciones que la pantalla puede llamar en el proceso principal
const api = {
  buscarPersona: (cedula: string): Promise<Persona | null> =>
    ipcRenderer.invoke('personal:buscar', cedula),
  listarCategorias: (): Promise<Categoria[]> => ipcRenderer.invoke('categorias:listar'),
  registrarTicket: (
    cedula: string,
    telefono: string,
    categoriaId: number,
    descripcion: string
  ): Promise<TicketRegistrado> =>
    ipcRenderer.invoke('tickets:registrar', cedula, telefono, categoriaId, descripcion)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
