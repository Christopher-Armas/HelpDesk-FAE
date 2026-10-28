import { ElectronAPI } from '@electron-toolkit/preload'
import type {
  AvisoCampana,
  BandejaAtencion,
  Categoria,
  DatosEquipo,
  DatosReporte,
  DatosSolucion,
  EventoHistorial,
  ItemEscalafon,
  LogosOrden,
  Persona,
  Tecnico,
  TicketConsulta,
  TicketRegistrado
} from '../shared/tipos'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      buscarPersona: (cedula: string) => Promise<Persona | null>
      listarGrados: () => Promise<ItemEscalafon[]>
      listarRepartos: () => Promise<ItemEscalafon[]>
      actualizarPersona: (
        cedula: string,
        gradoId: number,
        repartoId: number,
        telefono: string
      ) => Promise<number>
      listarCategorias: () => Promise<Categoria[]>
      reservarNumeroTicket: () => Promise<number>
      registrarTicket: (
        numero: number,
        cedula: string,
        telefono: string,
        descripcion: string,
        equipo: DatosEquipo | null
      ) => Promise<TicketRegistrado>

      // Atención de incidencias
      bandejaAtencion: () => Promise<BandejaAtencion>
      historialTicket: (id: number) => Promise<EventoHistorial[]>
      listarTecnicos: () => Promise<Tecnico[]>
      agregarTecnico: (nombres: string) => Promise<number>
      archivarVencidos: () => Promise<number>
      tomarTicket: (id: number, tecnicoId: number) => Promise<void>
      solucionarTicket: (id: number, datos: DatosSolucion) => Promise<void>
      ponerEnEspera: (id: number, motivo: string) => Promise<void>
      retomarTicket: (id: number) => Promise<void>
      reabrirTicket: (id: number, tecnicoId: number | null) => Promise<void>
      equipoDevuelto: (id: number, motivo: string) => Promise<void>
      // Consulta (solo lectura): todos los tickets de una persona
      ticketsDePersona: (cedula: string) => Promise<TicketConsulta[]>
      // Consulta (solo lectura): un ticket por su número; null si no existe
      ticketPorNumero: (numero: number) => Promise<TicketConsulta | null>
      // Bajas
      ticketsAnulados: () => Promise<TicketConsulta[]>
      anularTicket: (id: number, motivo: string) => Promise<void>
      // Reportes
      ticketsReporte: (desde: string, hasta: string) => Promise<TicketConsulta[]>
      reporteExcel: (datos: DatosReporte) => Promise<string | null>
      reportePdf: (datos: DatosReporte) => Promise<string | null>
      ordenesPdf: (ids: number[]) => Promise<string | null>
      logosOrden: () => Promise<LogosOrden>
      abrirArchivo: (ruta: string) => Promise<string>

      avisarTicketEnCurso: (numero: number | null) => void
      alCambiarTickets: (funcion: () => void) => () => void
      listarAvisos: () => Promise<AvisoCampana[]>
      estadoConexion: () => Promise<boolean>
      alCambiarConexion: (funcion: (conectado: boolean) => void) => () => void
    }
  }
}
