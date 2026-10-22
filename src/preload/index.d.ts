import { ElectronAPI } from '@electron-toolkit/preload'
import type {
  AvisoCampana,
  BandejaAtencion,
  Categoria,
  DatosSolucion,
  EventoHistorial,
  Persona,
  Tecnico,
  TicketRegistrado
} from '../shared/tipos'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      buscarPersona: (cedula: string) => Promise<Persona | null>
      listarCategorias: () => Promise<Categoria[]>
      reservarNumeroTicket: () => Promise<number>
      registrarTicket: (
        numero: number,
        cedula: string,
        telefono: string,
        descripcion: string,
        equipoEnTics: boolean
      ) => Promise<TicketRegistrado>

      // Atención de incidencias
      bandejaAtencion: () => Promise<BandejaAtencion>
      historialTicket: (id: number) => Promise<EventoHistorial[]>
      listarTecnicos: () => Promise<Tecnico[]>
      agregarTecnico: (nombres: string) => Promise<number>
      archivarVencidos: () => Promise<number>
      tomarTicket: (id: number, tecnicoId: number) => Promise<void>
      recibirEquipo: (id: number) => Promise<void>
      solucionarTicket: (id: number, datos: DatosSolucion) => Promise<void>
      ponerEnEspera: (id: number, motivo: string) => Promise<void>
      retomarTicket: (id: number) => Promise<void>
      reabrirTicket: (id: number) => Promise<void>
      equipoDevuelto: (id: number, motivo: string) => Promise<void>
      avisarTicketEnCurso: (numero: number | null) => void
      alCambiarTickets: (funcion: () => void) => () => void
      listarAvisos: () => Promise<AvisoCampana[]>    }
  }
}
