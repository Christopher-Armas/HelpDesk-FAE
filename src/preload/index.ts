import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type {
  BandejaAtencion,
  Categoria,
  DatosSolucion,
  EventoHistorial,
  Persona,
  Tecnico,
  TicketRegistrado
} from '../shared/tipos'

// Funciones que la pantalla puede llamar en el proceso principal
const api = {
  buscarPersona: (cedula: string): Promise<Persona | null> =>
    ipcRenderer.invoke('personal:buscar', cedula),
  listarCategorias: (): Promise<Categoria[]> => ipcRenderer.invoke('categorias:listar'),
  reservarNumeroTicket: (): Promise<number> => ipcRenderer.invoke('tickets:reservar'),
  registrarTicket: (
    numero: number,
    cedula: string,
    telefono: string,
    descripcion: string
  ): Promise<TicketRegistrado> =>
    ipcRenderer.invoke('tickets:registrar', numero, cedula, telefono, descripcion),

  // Atención de incidencias
  bandejaAtencion: (): Promise<BandejaAtencion> => ipcRenderer.invoke('atencion:bandeja'),
  historialTicket: (id: number): Promise<EventoHistorial[]> =>
    ipcRenderer.invoke('atencion:historial', id),
  listarTecnicos: (): Promise<Tecnico[]> => ipcRenderer.invoke('tecnicos:listar'),
  agregarTecnico: (nombres: string): Promise<number> =>
    ipcRenderer.invoke('tecnicos:agregar', nombres),
  archivarVencidos: (): Promise<number> => ipcRenderer.invoke('atencion:archivar'),
  tomarTicket: (id: number, tecnicoId: number, equipoEnTics: boolean): Promise<void> =>
    ipcRenderer.invoke('atencion:tomar', id, tecnicoId, equipoEnTics),
  recibirEquipo: (id: number): Promise<void> => ipcRenderer.invoke('atencion:recibir', id),
  solucionarTicket: (id: number, datos: DatosSolucion): Promise<void> =>
    ipcRenderer.invoke('atencion:solucionar', id, datos),
  ponerEnEspera: (id: number, motivo: string): Promise<void> =>
    ipcRenderer.invoke('atencion:espera', id, motivo),
  retomarTicket: (id: number): Promise<void> => ipcRenderer.invoke('atencion:retomar', id),
  reabrirTicket: (id: number): Promise<void> => ipcRenderer.invoke('atencion:reabrir', id),
  equipoDevuelto: (id: number): Promise<void> => ipcRenderer.invoke('atencion:devuelto', id),

  // Le dice al proceso principal si hay un ticket generado sin registrar (para avisar al cerrar)
  avisarTicketEnCurso: (numero: number | null): void => ipcRenderer.send('altas:en-curso', numero),

  // Avisa cuando cualquier PC registra o cambia un ticket. Devuelve la función para dejar de escuchar.
  alCambiarTickets: (funcion: () => void): (() => void) => {
    const oyente = (): void => funcion()
    ipcRenderer.on('tickets:cambio', oyente)
    return () => ipcRenderer.removeListener('tickets:cambio', oyente)
  }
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
