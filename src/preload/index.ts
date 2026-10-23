import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type {
  AvisoCampana,
  BandejaAtencion,
  Categoria,
  DatosEquipo,
  DatosSolucion,
  EventoHistorial,
  ItemEscalafon,
  Persona,
  Tecnico,
  TicketConsulta,
  TicketRegistrado
} from '../shared/tipos'

// Funciones que la pantalla puede llamar en el proceso principal
const api = {
  buscarPersona: (cedula: string): Promise<Persona | null> =>
    ipcRenderer.invoke('personal:buscar', cedula),
  listarGrados: (): Promise<ItemEscalafon[]> => ipcRenderer.invoke('grados:listar'),
  listarRepartos: (): Promise<ItemEscalafon[]> => ipcRenderer.invoke('repartos:listar'),
  actualizarPersona: (
    cedula: string,
    gradoId: number,
    repartoId: number,
    telefono: string
  ): Promise<number> =>
    ipcRenderer.invoke('personal:actualizar', cedula, gradoId, repartoId, telefono),
  listarCategorias: (): Promise<Categoria[]> => ipcRenderer.invoke('categorias:listar'),
  reservarNumeroTicket: (): Promise<number> => ipcRenderer.invoke('tickets:reservar'),
  registrarTicket: (
    numero: number,
    cedula: string,
    telefono: string,
    descripcion: string,
    // null si la persona no deja el equipo en TICs
    equipo: DatosEquipo | null
  ): Promise<TicketRegistrado> =>
    ipcRenderer.invoke('tickets:registrar', numero, cedula, telefono, descripcion, equipo),

  // Atención de incidencias
  bandejaAtencion: (): Promise<BandejaAtencion> => ipcRenderer.invoke('atencion:bandeja'),
  historialTicket: (id: number): Promise<EventoHistorial[]> =>
    ipcRenderer.invoke('atencion:historial', id),
  listarTecnicos: (): Promise<Tecnico[]> => ipcRenderer.invoke('tecnicos:listar'),
  agregarTecnico: (nombres: string): Promise<number> =>
    ipcRenderer.invoke('tecnicos:agregar', nombres),
  archivarVencidos: (): Promise<number> => ipcRenderer.invoke('atencion:archivar'),
  tomarTicket: (id: number, tecnicoId: number): Promise<void> =>
    ipcRenderer.invoke('atencion:tomar', id, tecnicoId),
  recibirEquipo: (id: number): Promise<void> => ipcRenderer.invoke('atencion:recibir', id),
  solucionarTicket: (id: number, datos: DatosSolucion): Promise<void> =>
    ipcRenderer.invoke('atencion:solucionar', id, datos),
  ponerEnEspera: (id: number, motivo: string): Promise<void> =>
    ipcRenderer.invoke('atencion:espera', id, motivo),
  retomarTicket: (id: number): Promise<void> => ipcRenderer.invoke('atencion:retomar', id),
  reabrirTicket: (id: number): Promise<void> => ipcRenderer.invoke('atencion:reabrir', id),
  equipoDevuelto: (id: number, motivo: string): Promise<void> =>
    ipcRenderer.invoke('atencion:devuelto', id, motivo),

  // Consulta (solo lectura): todos los tickets de una persona
  ticketsDePersona: (cedula: string): Promise<TicketConsulta[]> =>
    ipcRenderer.invoke('consulta:persona', cedula),

  // Le dice al proceso principal si hay un ticket generado sin registrar (para avisar al cerrar)
  avisarTicketEnCurso: (numero: number | null): void => ipcRenderer.send('altas:en-curso', numero),

  // Avisa cuando cualquier PC registra o cambia un ticket. Devuelve la función para dejar de escuchar.
  alCambiarTickets: (funcion: () => void): (() => void) => {
    const oyente = (): void => funcion()
    ipcRenderer.on('tickets:cambio', oyente)
    return () => ipcRenderer.removeListener('tickets:cambio', oyente)
  },

  // Avisos de la campana del HelpDesk
  listarAvisos: (): Promise<AvisoCampana[]> => ipcRenderer.invoke('avisos:listar')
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
