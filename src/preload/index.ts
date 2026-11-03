import { contextBridge, ipcRenderer } from 'electron'
import type {
  AvisoCampana,
  BandejaAtencion,
  CambioEscalafon,
  CargaEscalafon,
  CargaPreparada,
  CorreoPreparado,
  Categoria,
  DatosEquipo,
  DatosPersona,
  DatosReactivar,
  DatosRetomar,
  DatosReporte,
  DatosDevolucion,
  DatosSolucion,
  EventoHistorial,
  HojaFirmada,
  ItemEscalafon,
  LogosOrden,
  Notificacion,
  Persona,
  PersonaEncontrada,
  Seccion,
  Sesion,
  Subseccion,
  Tecnico,
  TicketConsulta,
  TicketsDeEtapa,
  EtapaSinSolucion,
  TicketRegistrado,
  RecordatorioEscalafon,
  VistaPreviaEscalafon
} from '../shared/tipos'

// Funciones que la pantalla puede llamar en el proceso principal
const api = {
  // Ingreso a la app (migración 017)
  obtenerSesion: (): Promise<Sesion | null> => ipcRenderer.invoke('sesion:obtener'),
  entrarTecnico: (tecnicoId: number): Promise<Sesion> =>
    ipcRenderer.invoke('sesion:tecnico', tecnicoId),
  entrarAdministrador: (usuario: string, clave: string): Promise<Sesion> =>
    ipcRenderer.invoke('sesion:admin', usuario, clave),
  cerrarSesion: (): Promise<void> => ipcRenderer.invoke('sesion:cerrar'),
  // Clave del administrador (migración 018): devuelven el código de recuperación nuevo
  cambiarClave: (actual: string, nueva: string): Promise<string> =>
    ipcRenderer.invoke('sesion:cambiar-clave', actual, nueva),
  recuperarClave: (usuario: string, codigo: string, nueva: string): Promise<string> =>
    ipcRenderer.invoke('sesion:recuperar', usuario, codigo, nueva),

  buscarPersona: (cedula: string): Promise<Persona | null> =>
    ipcRenderer.invoke('personal:buscar', cedula),
  buscarPersonasPorNombre: (nombre: string): Promise<PersonaEncontrada[]> =>
    ipcRenderer.invoke('personal:buscarNombre', nombre),
  // Abre WhatsApp con el mensaje ya escrito para la persona del ticket
  abrirWhatsApp: (telefono: string, texto: string): Promise<void> =>
    ipcRenderer.invoke('whatsapp:abrir', telefono, texto),
  listarGrados: (): Promise<ItemEscalafon[]> => ipcRenderer.invoke('grados:listar'),
  listarRepartos: (): Promise<ItemEscalafon[]> => ipcRenderer.invoke('repartos:listar'),
  actualizarPersona: (cedula: string, datos: DatosPersona): Promise<number> =>
    ipcRenderer.invoke('personal:actualizar', cedula, datos),
  // Correo institucional de la persona (027); devuelve si cambió
  guardarCorreo: (cedula: string, correo: string): Promise<boolean> =>
    ipcRenderer.invoke('personal:correo', cedula, correo),
  // Hoja de trabajo firmada con FirmaEC y avisos por correo (027)
  hojaFirmada: (id: number): Promise<HojaFirmada | null> => ipcRenderer.invoke('hojas:info', id),
  // ELECTRONICA: firmada con FirmaEC; MANUSCRITA: firmada a mano y escaneada (028)
  adjuntarHojaFirmada: (
    id: number,
    tipo: 'ELECTRONICA' | 'MANUSCRITA'
  ): Promise<HojaFirmada | null> => ipcRenderer.invoke('hojas:adjuntar', id, tipo),
  // "Preparar correo" desde el correo del técnico (028)
  prepararCorreo: (id: number): Promise<CorreoPreparado> =>
    ipcRenderer.invoke('hojas:preparar', id),
  abrirProgramaCorreo: (id: number): Promise<void> => ipcRenderer.invoke('hojas:abrirCorreo', id),
  marcarCorreoEnviado: (id: number): Promise<void> => ipcRenderer.invoke('hojas:enviado', id),
  abrirHojaFirmada: (id: number): Promise<string> => ipcRenderer.invoke('hojas:abrir', id),
  hojasPorFirmar: (): Promise<TicketConsulta[]> => ipcRenderer.invoke('hojas:porFirmar'),
  notificacionesTicket: (id: number): Promise<Notificacion[]> =>
    ipcRenderer.invoke('notificaciones:ticket', id),
  // Directorías y secciones (migración 015)
  listarDirectorias: (): Promise<ItemEscalafon[]> => ipcRenderer.invoke('directorias:listar'),
  listarSecciones: (): Promise<Seccion[]> => ipcRenderer.invoke('secciones:listar'),
  agregarDirectoria: (nombre: string): Promise<number> =>
    ipcRenderer.invoke('directorias:agregar', nombre),
  agregarSeccion: (directoriaId: number, nombre: string): Promise<number> =>
    ipcRenderer.invoke('secciones:agregar', directoriaId, nombre),
  // Subsecciones (migración 020)
  listarSubsecciones: (): Promise<Subseccion[]> => ipcRenderer.invoke('subsecciones:listar'),
  agregarSubseccion: (seccionId: number, nombre: string): Promise<number> =>
    ipcRenderer.invoke('subsecciones:agregar', seccionId, nombre),
  listarCategorias: (): Promise<Categoria[]> => ipcRenderer.invoke('categorias:listar'),
  reservarNumeroTicket: (): Promise<number> => ipcRenderer.invoke('tickets:reservar'),
  registrarTicket: (
    numero: number,
    cedula: string,
    telefono: string,
    descripcion: string,
    // null si la persona no deja el equipo en TICs
    equipo: DatosEquipo | null,
    // Código del sticker del equipo (migración 022); '' si no aplica
    codigo: string
  ): Promise<TicketRegistrado> =>
    ipcRenderer.invoke('tickets:registrar', numero, cedula, telefono, descripcion, equipo, codigo),

  // Atención técnica
  bandejaAtencion: (): Promise<BandejaAtencion> => ipcRenderer.invoke('atencion:bandeja'),
  historialTicket: (id: number): Promise<EventoHistorial[]> =>
    ipcRenderer.invoke('atencion:historial', id),
  listarTecnicos: (): Promise<Tecnico[]> => ipcRenderer.invoke('tecnicos:listar'),
  agregarTecnico: (nombres: string): Promise<number> =>
    ipcRenderer.invoke('tecnicos:agregar', nombres),
  archivarVencidos: (): Promise<number> => ipcRenderer.invoke('atencion:archivar'),
  tomarTicket: (id: number, tecnicoId: number): Promise<void> =>
    ipcRenderer.invoke('atencion:tomar', id, tecnicoId),
  solucionarTicket: (id: number, datos: DatosSolucion): Promise<void> =>
    ipcRenderer.invoke('atencion:solucionar', id, datos),
  ponerEnEspera: (id: number, motivo: string): Promise<void> =>
    ipcRenderer.invoke('atencion:espera', id, motivo),
  retomarTicket: (id: number, equipo: DatosRetomar | null = null): Promise<void> =>
    ipcRenderer.invoke('atencion:retomar', id, equipo),
  // tecnicoId solo si el ticket se archivó sin técnico; si no, null
  reabrirTicket: (id: number, tecnicoId: number | null): Promise<void> =>
    ipcRenderer.invoke('atencion:reabrir', id, tecnicoId),
  equipoDevuelto: (id: number, datos: DatosDevolucion): Promise<void> =>
    ipcRenderer.invoke('atencion:devuelto', id, datos),

  // Consulta (solo lectura): todos los tickets de una persona
  ticketsDePersona: (cedula: string): Promise<TicketConsulta[]> =>
    ipcRenderer.invoke('consulta:persona', cedula),
  // Consulta (solo lectura): un ticket por su número; null si no existe
  ticketPorNumero: (numero: number): Promise<TicketConsulta | null> =>
    ipcRenderer.invoke('consulta:numero', numero),
  // Equipos por devolver: los archivados cuyo equipo ya se devolvió
  equiposDevueltos: (): Promise<TicketConsulta[]> => ipcRenderer.invoke('consulta:devueltos'),
  ticketsDeEtapa: (etapa: EtapaSinSolucion): Promise<TicketsDeEtapa> =>
    ipcRenderer.invoke('consulta:etapa', etapa),

  // Bajas: los tickets dados de baja y dar de baja uno (ANULADO, con motivo)
  ticketsAnulados: (): Promise<TicketConsulta[]> => ipcRenderer.invoke('bajas:listar'),
  anularTicket: (id: number, motivo: string): Promise<void> =>
    ipcRenderer.invoke('bajas:anular', id, motivo),

  // Reportes: los tickets entre dos fechas (ISO) y guardarlos en Excel o PDF (null si se cancela)
  ticketsReporte: (desde: string, hasta: string): Promise<TicketConsulta[]> =>
    ipcRenderer.invoke('reportes:tickets', desde, hasta),
  reporteExcel: (datos: DatosReporte): Promise<string | null> =>
    ipcRenderer.invoke('reportes:excel', datos),
  reportePdf: (datos: DatosReporte): Promise<string | null> =>
    ipcRenderer.invoke('reportes:pdf', datos),
  // Órdenes de trabajo de uno o varios tickets en un PDF, con el formato de la hoja impresa
  // (null si se cancela)
  ordenesPdf: (ids: number[]): Promise<string | null> =>
    ipcRenderer.invoke('reportes:ordenes', ids),
  // Escudo y logo de la FAE para el encabezado de la orden en pantalla
  logosOrden: (): Promise<LogosOrden> => ipcRenderer.invoke('orden:logos'),
  abrirArchivo: (ruta: string): Promise<string> => ipcRenderer.invoke('reportes:abrir', ruta),

  // Modificación: traer una orden por su número, corregir el trabajo realizado y reactivar (014)
  obtenerOrden: (id: number): Promise<TicketConsulta | null> =>
    ipcRenderer.invoke('modificacion:orden', id),
  corregirTrabajo: (id: number, trabajo: string): Promise<void> =>
    ipcRenderer.invoke('modificacion:corregir', id, trabajo),
  reactivarTicket: (id: number, datos: DatosReactivar): Promise<void> =>
    ipcRenderer.invoke('modificacion:reactivar', id, datos),

  // Le dice al proceso principal si hay un ticket generado sin registrar (para avisar al cerrar)
  avisarTicketEnCurso: (numero: number | null): void => ipcRenderer.send('altas:en-curso', numero),

  // Avisa cuando cualquier PC registra o cambia un ticket. Devuelve la función para dejar de escuchar.
  alCambiarTickets: (funcion: () => void): (() => void) => {
    const oyente = (): void => funcion()
    ipcRenderer.on('tickets:cambio', oyente)
    return () => ipcRenderer.removeListener('tickets:cambio', oyente)
  },

  // Botones de la barra de título: minimizar, maximizar o restaurar, y cerrar
  botonVentana: (accion: 'minimizar' | 'maximizar' | 'cerrar'): void =>
    ipcRenderer.send('ventana:boton', accion),
  ventanaMaximizada: (): Promise<boolean> => ipcRenderer.invoke('ventana:maximizada'),
  alCambiarVentana: (funcion: (maximizada: boolean) => void): (() => void) => {
    const oyente = (_e: unknown, maximizada: boolean): void => funcion(maximizada)
    ipcRenderer.on('ventana:cambio', oyente)
    return () => ipcRenderer.removeListener('ventana:cambio', oyente)
  },

  // Avisos de la campana del HelpDesk
  listarAvisos: (): Promise<AvisoCampana[]> => ipcRenderer.invoke('avisos:listar'),

  // Conexión con el servidor: si responde ahora, y aviso cuando se cae o vuelve
  estadoConexion: (): Promise<boolean> => ipcRenderer.invoke('conexion:estado'),
  alCambiarConexion: (funcion: (conectado: boolean) => void): (() => void) => {
    const oyente = (_e: unknown, conectado: boolean): void => funcion(conectado)
    ipcRenderer.on('conexion:cambio', oyente)
    return () => ipcRenderer.removeListener('conexion:cambio', oyente)
  },

  // Actualizar escalafón (migración 021, solo administrador). elegirExcelEscalafon devuelve null si
  // se cancela la ventana de elegir archivo.
  elegirExcelEscalafon: (): Promise<CargaPreparada | null> =>
    ipcRenderer.invoke('escalafon:elegir'),
  cambiosEscalafon: (carga: number): Promise<CambioEscalafon[]> =>
    ipcRenderer.invoke('escalafon:cambios', carga),
  aplicarEscalafon: (carga: number, confirmarPocos: boolean): Promise<VistaPreviaEscalafon> =>
    ipcRenderer.invoke('escalafon:aplicar', carga, confirmarPocos),
  descartarEscalafon: (carga: number): Promise<void> =>
    ipcRenderer.invoke('escalafon:descartar', carga),
  cargasEscalafon: (): Promise<CargaEscalafon[]> => ipcRenderer.invoke('escalafon:cargas'),
  detalleCargaEscalafon: (carga: number): Promise<CambioEscalafon[]> =>
    ipcRenderer.invoke('escalafon:detalle', carga),
  recordatorioEscalafon: (): Promise<RecordatorioEscalafon> =>
    ipcRenderer.invoke('escalafon:recordatorio')
}

// La pantalla solo ve window.api: una función por cada cosa que puede pedir, con su canal fijo.
// Antes también se exponía window.electron (de la plantilla), que deja enviar mensajes a cualquier
// canal; no lo usaba ninguna pantalla y se quitó (seguridad, 2026-10-28). Con contextIsolation y
// sandbox activados (main/index.ts), este archivo solo puede usar el módulo 'electron'.
contextBridge.exposeInMainWorld('api', api)
