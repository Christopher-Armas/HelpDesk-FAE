import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { Api } from './index.d'

// Funciones que las pantallas pueden llamar
const api: Api = {
  buscarPersona: (cedula) => ipcRenderer.invoke('personal:buscar', cedula),
  registrarTicket: (cedula, telefono, descripcion) =>
    ipcRenderer.invoke('tickets:registrar', cedula, telefono, descripcion)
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
