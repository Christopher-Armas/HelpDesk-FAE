import { ElectronAPI } from '@electron-toolkit/preload'
import type {
  AvisoCampana,
  BandejaAtencion,
  Categoria,
  DatosEquipo,
  DatosPersona,
  DirectoriaConSecciones,
  NivelCatalogo,
  DatosReactivar,
  DatosSolucion,
  EventoHistorial,
  ItemEscalafon,
  Persona,
  Seccion,
  Sesion,
  Subseccion,
  Tecnico,
  TicketConsulta,
  TicketRegistrado
} from '../shared/tipos'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      obtenerSesion: () => Promise<Sesion | null>
      entrarTecnico: (tecnicoId: number) => Promise<Sesion>
      entrarAdministrador: (usuario: string, clave: string) => Promise<Sesion>
      cerrarSesion: () => Promise<void>
      cambiarClave: (actual: string, nueva: string) => Promise<string>
      recuperarClave: (usuario: string, codigo: string, nueva: string) => Promise<string>
      buscarPersona: (cedula: string) => Promise<Persona | null>
      listarGrados: () => Promise<ItemEscalafon[]>
      listarRepartos: () => Promise<ItemEscalafon[]>
      actualizarPersona: (cedula: string, datos: DatosPersona) => Promise<number>
      catalogoDirectorias: () => Promise<DirectoriaConSecciones[]>
      renombrarCatalogo: (que: NivelCatalogo, id: number, nombre: string) => Promise<void>
      unirCatalogo: (que: NivelCatalogo, origen: number, destino: number) => Promise<number>
      listarDirectorias: () => Promise<ItemEscalafon[]>
      listarSecciones: () => Promise<Seccion[]>
      agregarDirectoria: (nombre: string) => Promise<number>
      agregarSeccion: (directoriaId: number, nombre: string) => Promise<number>
      listarSubsecciones: () => Promise<Subseccion[]>
      agregarSubseccion: (seccionId: number, nombre: string) => Promise<number>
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
      // Modificación (014)
      obtenerOrden: (id: number) => Promise<TicketConsulta | null>
      corregirTrabajo: (id: number, trabajo: string) => Promise<void>
      reactivarTicket: (id: number, datos: DatosReactivar) => Promise<void>

      avisarTicketEnCurso: (numero: number | null) => void
      alCambiarTickets: (funcion: () => void) => () => void
      listarAvisos: () => Promise<AvisoCampana[]>
      estadoConexion: () => Promise<boolean>
      alCambiarConexion: (funcion: (conectado: boolean) => void) => () => void
    }
  }
}
