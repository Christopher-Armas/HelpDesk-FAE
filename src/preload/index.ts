import { contextBridge, ipcRenderer } from 'electron'
import type { ConsultaEquipoTicket, PaginaEquipoTicket } from '../shared/seleccionEquipo'
import type { EstadoBase } from '../shared/versionBase'
import type { ClaveImagen } from '../shared/imagenes'
import type { ConsultaParque, PaginaParque, FiltroComponente } from '../shared/parqueInformatico'
import type {
  CargaAnterior,
  EntregaPase,
  Pase,
  PaseNuevo,
  ResultadoDeshacer,
  RevisionDeshacer
} from '../shared/pases'
import type {
  CompletarUbicacion,
  PanelRastreo,
  ReemplazoEquipo,
  UbicacionCompletada
} from '../shared/rastreoEquipos'
import type { CierreRemoto, PanelConexiones } from '../shared/conexiones'
import type {
  EstadoInicio,
  EstadoServidorAutomatico,
  IngresoAutomatico
} from '../shared/inicioAutomatico'
import type {
  AvisoCampana,
  BandejaAtencion,
  CambioEscalafon,
  EquipoLibreEscalafon,
  CargaEscalafon,
  CargaPreparada,
  Categoria,
  CambiosAbierto,
  DatosEquipo,
  DatosEquipoNuevo,
  DatosInforme,
  DatosPersona,
  DatosReactivar,
  DatosRetomar,
  DatosReporte,
  DatosDevolucion,
  DatosSolucion,
  EventoHistorial,
  ItemEscalafon,
  LogosOrden,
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
  ResumenSolicitante,
  RecordatorioEscalafon,
  UsuarioAdministrador,
  EntradaActividad,
  ControlNumeracion,
  EstadoEncerado,
  ResultadoEncerado,
  UsuarioTecnico,
  RepartoTrabajo,
  TecnicoEliminado,
  UsuarioSolicitante,
  FiltroHabilitacion,
  VistaHabilitacion,
  ResultadoHabilitacion,
  VistaPreviaEscalafon,
  ArchivoInventario,
  CargaInventarioPreparada,
  Equipo,
  EventoEquipo,
  VistaPreviaInventario,
  NumeroReservado,
  Plazos,
  CustodioNuevo,
  FichaEquipoDatos,
  MovimientoEquipo,
  ResumenEquipos,
  SituacionEquipo,
  TipoMovimiento,
  FirmaInforme,
  DatosFijosInforme,
  DirectoriaDeUnidad,
  InformeEmitido,
  ParqueDeReparto,
  RevisionCargaInventario,
  SiglasInforme,
  SiglasPropias,
  TecnicoFirma,
  FirmasOrden,
  GradoPrioridad,
  NivelPrioridad,
  PrioridadTicket
} from '../shared/tipos'
import type { DatosInformeTecnico } from '../shared/informeTecnico'
import type { Revision } from '../shared/revisionRespaldo'
import type { FraseCambiada } from '../shared/fraseRespaldo'
import type {
  AvancePreparacion,
  ClavesServidor,
  EstadoPreparacion
} from '../shared/prepararServidor'
import type { EntradaRegistro } from '../shared/registroErrores'
import type {
  DatosConfiguracion,
  EstadoConfiguracion,
  ResultadoConexion
} from '../shared/configuracionInicial'

// Funciones que la pantalla puede llamar en el proceso principal
const api = {
  prepararHabilitacionSolicitantes: (filtro: FiltroHabilitacion): Promise<VistaHabilitacion> =>
    ipcRenderer.invoke('usuarios:preparar-habilitacion', filtro),
  habilitarLoteSolicitantes: (id: string, cedulas: string[]): Promise<ResultadoHabilitacion> =>
    ipcRenderer.invoke('usuarios:habilitar-lote', id, cedulas),
  entrarUsuario: (cedula: string, clave: string): Promise<Sesion> =>
    ipcRenderer.invoke('sesion:usuario', cedula, clave),
  listarSolicitantes: (): Promise<UsuarioSolicitante[]> =>
    ipcRenderer.invoke('usuarios:solicitantes'),
  habilitarSolicitante: (cedula: string): Promise<string> =>
    ipcRenderer.invoke('usuarios:habilitar-solicitante', cedula),
  quitarSolicitante: (id: number): Promise<void> =>
    ipcRenderer.invoke('usuarios:quitar-solicitante', id),
  activarSolicitante: (id: number, activo: boolean): Promise<void> =>
    ipcRenderer.invoke('usuarios:activar-solicitante', id, activo),
  datosSolicitud: (): Promise<{ persona: Persona | null; equipos: Equipo[] }> =>
    ipcRenderer.invoke('solicitudes:datos'),
  registrarSolicitud: (datos: {
    clave: string
    telefono: string
    descripcion: string
    equipoId: number | null
    equipoNuevo?: string
    // Servicio sin equipo: 'red', 'impresora' u 'otro'
    servicio?: string
    dejaEquipo?: boolean
    // El equipo descrito: 'asignar' si ya esta en el inventario a nombre de otro
    equipoAccion?: 'registrar' | 'asignar'
  }): Promise<TicketRegistrado> => ipcRenderer.invoke('solicitudes:registrar', datos),
  agregarUbicacionSolicitante: (
    tipo: 'directoria' | 'seccion' | 'subseccion',
    padreId: number | null,
    nombre: string
  ): Promise<number> => ipcRenderer.invoke('solicitudes:agregar-ubicacion', tipo, padreId, nombre),
  abrirOrdenSolicitante: (ruta: string): Promise<string> =>
    ipcRenderer.invoke('solicitudes:abrir', ruta),
  resumenSolicitante: (): Promise<ResumenSolicitante> => ipcRenderer.invoke('solicitudes:resumen'),
  catalogosSolicitante: (): Promise<{
    directorias: ItemEscalafon[]
    secciones: Seccion[]
    subsecciones: Subseccion[]
  }> => ipcRenderer.invoke('solicitudes:catalogos'),
  actualizarDatosSolicitante: (datos: {
    telefono: string
    correo: string
    directoriaId: number | null
    seccionId: number | null
    subseccionId: number | null
  }): Promise<Persona | null> => ipcRenderer.invoke('solicitudes:actualizar-datos', datos),
  imprimirSolicitud: (id: number): Promise<string | null> =>
    ipcRenderer.invoke('solicitudes:imprimir', id),
  // Ingreso a la app (migracion 017)
  obtenerSesion: (): Promise<Sesion | null> => ipcRenderer.invoke('sesion:obtener'),
  // Tecnico con clave (032): si todavia no tiene, la crea la primera vez
  estadoTecnico: (tecnicoId: number): Promise<{ tieneClave: boolean }> =>
    ipcRenderer.invoke('sesion:estado-tecnico', tecnicoId),
  entrarTecnico: (tecnicoId: number, clave: string): Promise<Sesion> =>
    ipcRenderer.invoke('sesion:tecnico', tecnicoId, clave),
  crearClaveTecnico: (tecnicoId: number, clave: string): Promise<Sesion> =>
    ipcRenderer.invoke('sesion:crear-clave-tecnico', tecnicoId, clave),
  entrarAdministrador: (usuario: string, clave: string): Promise<Sesion> =>
    ipcRenderer.invoke('sesion:admin', usuario, clave),
  cerrarSesion: (): Promise<void> => ipcRenderer.invoke('sesion:cerrar'),
  // Cambiar la clave de quien entro. Administrador (018): devuelve el codigo de recuperacion nuevo.
  // Tecnico (032): devuelve vacio.
  cambiarClave: (actual: string, nueva: string): Promise<string> =>
    ipcRenderer.invoke('sesion:cambiar-clave', actual, nueva),
  recuperarClave: (usuario: string, codigo: string, nueva: string): Promise<string> =>
    ipcRenderer.invoke('sesion:recuperar', usuario, codigo, nueva),
  // Pantalla "Usuarios y claves" (032, solo administrador)
  listarUsuarios: (): Promise<{
    administradores: UsuarioAdministrador[]
    tecnicos: UsuarioTecnico[]
  }> => ipcRenderer.invoke('usuarios:listar'),
  // Reparto de trabajo (076): el de quien entro, y cambiarlo (solo el maestro)
  repartoTrabajo: (): Promise<RepartoTrabajo | null> =>
    ipcRenderer.invoke('sesion:reparto-trabajo'),
  cambiarRepartoTrabajo: (
    rol: 'tecnico' | 'admin',
    id: number,
    repartoId: number | null
  ): Promise<void> => ipcRenderer.invoke('usuarios:cambiar-reparto-trabajo', rol, id, repartoId),
  crearAdministrador: (usuario: string, nombre: string, maestro: boolean): Promise<string> =>
    ipcRenderer.invoke('usuarios:crear-admin', usuario, nombre, maestro),
  // Firmas de la orden de trabajo (059): leer con sesion, guardar solo el administrador
  firmasOrden: (): Promise<FirmasOrden> => ipcRenderer.invoke('firmas:obtener'),
  // Firma del informe tecnico (080)
  firmaInforme: (): Promise<FirmaInforme> => ipcRenderer.invoke('firmas:informe'),
  datosInforme: (): Promise<DatosFijosInforme> => ipcRenderer.invoke('firmas:datos-informe'),
  informesEmitidos: (): Promise<InformeEmitido[]> =>
    ipcRenderer.invoke('reportes:informes-emitidos'),
  recordarDatosInforme: (datos: DatosFijosInforme): Promise<DatosFijosInforme> =>
    ipcRenderer.invoke('firmas:recordar-datos-informe', datos),
  tecnicosFirmaInforme: (): Promise<TecnicoFirma[]> =>
    ipcRenderer.invoke('firmas:tecnicos-informe'),
  guardarFirmaInforme: (datos: FirmaInforme): Promise<FirmaInforme> =>
    ipcRenderer.invoke('firmas:guardar-informe', datos),
  guardarFirmaOrden: (
    quien: 'supervisor' | 'jefe',
    nombre: string,
    cedula: string
  ): Promise<FirmasOrden> => ipcRenderer.invoke('firmas:guardar', quien, nombre, cedula),
  // Encerar el sistema (061, solo el administrador maestro, con su clave)
  estadoEncerado: (): Promise<EstadoEncerado> => ipcRenderer.invoke('encerar:estado'),
  encerarSistema: (clave: string, motivo: string): Promise<ResultadoEncerado> =>
    ipcRenderer.invoke('encerar:ejecutar', clave, motivo),
  // Registro de actividad (058, solo el administrador maestro)
  listarActividad: (
    desde: string,
    hasta: string,
    texto: string,
    rol: string
  ): Promise<EntradaActividad[]> =>
    ipcRenderer.invoke('actividad:listar', desde, hasta, texto, rol),
  tipoAdministrador: (id: number, maestro: boolean): Promise<void> =>
    ipcRenderer.invoke('usuarios:tipo-admin', id, maestro),
  restablecerAdministrador: (id: number): Promise<string> =>
    ipcRenderer.invoke('usuarios:restablecer-admin', id),
  activarAdministrador: (id: number, activo: boolean): Promise<void> =>
    ipcRenderer.invoke('usuarios:activar-admin', id, activo),
  desbloquearAdministrador: (id: number): Promise<void> =>
    ipcRenderer.invoke('usuarios:desbloquear-admin', id),
  crearTecnico: (nombres: string, cedula: string): Promise<number> =>
    ipcRenderer.invoke('usuarios:crear-tecnico', nombres, cedula),
  restablecerTecnico: (id: number): Promise<void> =>
    ipcRenderer.invoke('usuarios:restablecer-tecnico', id),
  vincularCedulaTecnico: (id: number, cedula: string): Promise<void> =>
    ipcRenderer.invoke('usuarios:cedula-tecnico', id, cedula),
  activarTecnico: (id: number, activo: boolean): Promise<void> =>
    ipcRenderer.invoke('usuarios:activar-tecnico', id, activo),
  desbloquearTecnico: (id: number): Promise<void> =>
    ipcRenderer.invoke('usuarios:desbloquear-tecnico', id),
  eliminarTecnico: (id: number, motivo: string): Promise<void> =>
    ipcRenderer.invoke('usuarios:eliminar-tecnico', id, motivo),
  tecnicosEliminados: (): Promise<TecnicoEliminado[]> =>
    ipcRenderer.invoke('usuarios:tecnicos-eliminados'),
  // Control de equipos (033 y 035, solo administrador). abrirInventario devuelve null si se
  // cancela; prepararInventario usa el archivo abierto con las columnas ya relacionadas.
  plantillaInventario: (): Promise<string | null> => ipcRenderer.invoke('equipos:plantilla'),
  abrirInventario: (): Promise<ArchivoInventario | null> => ipcRenderer.invoke('equipos:abrir'),
  prepararInventario: (
    repartoId: number,
    mapeo: Partial<Record<string, number>>,
    nombreFormato: string | null
  ): Promise<CargaInventarioPreparada> =>
    ipcRenderer.invoke('equipos:preparar', repartoId, mapeo, nombreFormato),
  // Con las directorias decididas para las unidades del archivo (085)
  aplicarInventario: (
    carga: number,
    mover: boolean,
    directorias: DirectoriaDeUnidad[]
  ): Promise<VistaPreviaInventario> =>
    ipcRenderer.invoke('equipos:aplicar', carga, mover, directorias),
  // Cuantos equipos en uso tiene cada reparto (selectores de reparto, 2026-12-10)
  parqueDeRepartos: (): Promise<ParqueDeReparto[]> => ipcRenderer.invoke('equipos:parque-repartos'),
  // Responsables por confirmar y directorias nuevas de una carga (085)
  revisarCargaInventario: (carga: number): Promise<RevisionCargaInventario> =>
    ipcRenderer.invoke('equipos:revisar-carga', carga),
  elegirResponsableInventario: (
    carga: number,
    fila: number,
    cedula: string | null
  ): Promise<void> => ipcRenderer.invoke('equipos:elegir-responsable', carga, fila, cedula),
  crearReparto: (nombre: string): Promise<ItemEscalafon> =>
    ipcRenderer.invoke('equipos:crear-reparto', nombre),
  // Deshacer una carga (074). null: la base todavia no tiene esa opcion
  cargasAnteriores: (): Promise<CargaAnterior[] | null> => ipcRenderer.invoke('cargas:listar'),
  revisarDeshacerCarga: (carga: number): Promise<RevisionDeshacer> =>
    ipcRenderer.invoke('cargas:revisar', carga),
  deshacerCarga: (carga: number, motivo: string): Promise<ResultadoDeshacer> =>
    ipcRenderer.invoke('cargas:deshacer', carga, motivo),
  // Pases (075). Registrar y entregar devuelven los numeros de las actas
  listarPases: (): Promise<Pase[]> => ipcRenderer.invoke('pases:listar'),
  registrarPase: ({ cedula, ...datos }: PaseNuevo): Promise<number[]> =>
    ipcRenderer.invoke('pases:registrar', cedula, datos),
  entregarEquiposPase: (cedula: string, pase: number, equipos: EntregaPase[]): Promise<number[]> =>
    ipcRenderer.invoke('pases:entregar', cedula, pase, equipos),
  completarPase: (cedula: string, pase: number): Promise<void> =>
    ipcRenderer.invoke('pases:completar', cedula, pase),
  anularPase: (cedula: string, pase: number, motivo: string): Promise<void> =>
    ipcRenderer.invoke('pases:anular', cedula, pase, motivo),
  descartarInventario: (carga: number): Promise<void> =>
    ipcRenderer.invoke('equipos:descartar', carga),
  buscarEquipos: (
    texto: string,
    repartoId: number | null,
    responsable: 'con' | 'sin' | null = null
  ): Promise<Equipo[]> => ipcRenderer.invoke('equipos:buscar', texto, repartoId, responsable),
  equiposSinResponsable: (): Promise<Equipo[]> => ipcRenderer.invoke('equipos:sin-responsable'),
  // Los equipos asignados a una persona (Altas)
  equiposDePersona: (cedula: string): Promise<Equipo[]> =>
    ipcRenderer.invoke('equipos:de-persona', cedula),
  // Buscar otro equipo del inventario desde Altas
  buscarEquiposParaTicket: (texto: string): Promise<Equipo[]> =>
    ipcRenderer.invoke('equipos:buscar-para-ticket', texto),
  elegirEquipoParaTicket: (consulta: ConsultaEquipoTicket): Promise<PaginaEquipoTicket> =>
    ipcRenderer.invoke('equipos:elegir-para-ticket', consulta),
  // Registrar desde Altas un equipo que no esta en el inventario (037)
  registrarEquipo: (cedula: string, datos: DatosEquipoNuevo): Promise<Equipo> =>
    ipcRenderer.invoke('equipos:registrar', cedula, datos),
  asignarResponsable: (id: number, cedula: string): Promise<void> =>
    ipcRenderer.invoke('equipos:asignar', id, cedula),
  historialEquipo: (id: number): Promise<EventoEquipo[]> =>
    ipcRenderer.invoke('equipos:historial', id),
  ticketsDeEquipo: (id: number): Promise<TicketConsulta[]> =>
    ipcRenderer.invoke('equipos:tickets', id),
  // De quien es un codigo escrito a mano en Altas (de la oficina, 2026-11-09)
  equipoPorCodigo: (codigo: string): Promise<Equipo | null> =>
    ipcRenderer.invoke('equipos:por-codigo', codigo),
  // Panel de equipos (041 y 042): tecnicos y administradores; dar de baja, solo el administrador
  equiposDelPanel: (busqueda: string, situacion: SituacionEquipo | null): Promise<Equipo[]> =>
    ipcRenderer.invoke('panel-equipos:listar', busqueda, situacion),
  resumenEquipos: (repartoId: number | null = null): Promise<ResumenEquipos> =>
    ipcRenderer.invoke('panel-equipos:resumen', repartoId),
  paginaParque: (consulta: ConsultaParque): Promise<PaginaParque> =>
    ipcRenderer.invoke('panel-equipos:pagina', consulta),
  consultarRastreo: (): Promise<PanelRastreo> => ipcRenderer.invoke('rastreo:consultar'),
  completarUbicaciones: (propuestas: CompletarUbicacion[]): Promise<number> =>
    ipcRenderer.invoke('rastreo:completar', propuestas),
  completarUbicacionPersona: (cedula: string): Promise<UbicacionCompletada | null> =>
    ipcRenderer.invoke('rastreo:completar-persona', cedula),
  reemplazarEquipo: (datos: ReemplazoEquipo): Promise<number[]> =>
    ipcRenderer.invoke('rastreo:reemplazar', datos),
  equipoDelPanel: (id: number): Promise<Equipo> => ipcRenderer.invoke('panel-equipos:equipo', id),
  listarUbicaciones: (): Promise<ItemEscalafon[]> =>
    ipcRenderer.invoke('panel-equipos:ubicaciones'),
  agregarUbicacion: (nombre: string): Promise<number> =>
    ipcRenderer.invoke('panel-equipos:agregar-ubicacion', nombre),
  ingresarEquipo: (ficha: FichaEquipoDatos, custodio: CustodioNuevo): Promise<Equipo> =>
    ipcRenderer.invoke('panel-equipos:ingresar', ficha, custodio),
  editarEquipo: (id: number, ficha: FichaEquipoDatos): Promise<Equipo> =>
    ipcRenderer.invoke('panel-equipos:editar', id, ficha),
  // Eliminar del parque un equipo metido por error (078, solo el maestro); devuelve su codigo TIC
  eliminarEquipo: (id: number, motivo: string): Promise<string> =>
    ipcRenderer.invoke('panel-equipos:eliminar', id, motivo),
  moverEquipo: (
    id: number,
    tipo: TipoMovimiento,
    custodio: CustodioNuevo | null,
    motivo: string
  ): Promise<number> => ipcRenderer.invoke('panel-equipos:mover', id, tipo, custodio, motivo),
  movimientosEquipo: (id: number): Promise<MovimientoEquipo[]> =>
    ipcRenderer.invoke('panel-equipos:movimientos', id),
  imprimirActa: (movimiento: number): Promise<string | null> =>
    ipcRenderer.invoke('panel-equipos:acta', movimiento),
  // Reporte de equipos en Excel o PDF de los equipos elegidos: solo el administrador
  reporteEquipos: (
    formato: 'excel' | 'pdf',
    ids: number[],
    linea: string,
    columnas: string[]
  ): Promise<string | null> =>
    ipcRenderer.invoke('reportes:equipos', formato, ids, linea, columnas),
  // Informe de equipos en Excel: solo el administrador
  equiposExcel: (
    busqueda: string,
    situacion: SituacionEquipo | null,
    componente: FiltroComponente | null = null,
    repartoId: number | null = null
  ): Promise<string | null> =>
    ipcRenderer.invoke('panel-equipos:excel', busqueda, situacion, componente, repartoId),

  buscarPersona: (cedula: string): Promise<Persona | null> =>
    ipcRenderer.invoke('personal:buscar', cedula),
  buscarPersonasPorNombre: (nombre: string): Promise<PersonaEncontrada[]> =>
    ipcRenderer.invoke('personal:buscarNombre', nombre),
  listarGrados: (): Promise<ItemEscalafon[]> => ipcRenderer.invoke('grados:listar'),
  listarRepartos: (): Promise<ItemEscalafon[]> => ipcRenderer.invoke('repartos:listar'),
  actualizarPersona: (cedula: string, datos: DatosPersona): Promise<number> =>
    ipcRenderer.invoke('personal:actualizar', cedula, datos),
  opcionesCorreo: (cedula: string): Promise<string[]> =>
    ipcRenderer.invoke('personal:opciones-correo', cedula),
  opcionesCorreoSolicitante: (): Promise<string[]> =>
    ipcRenderer.invoke('solicitudes:opciones-correo'),
  guardarCorreo: (cedula: string, correo: string): Promise<boolean> =>
    ipcRenderer.invoke('personal:correo', cedula, correo),
  // Directorias y secciones (migracion 015)
  listarDirectorias: (): Promise<ItemEscalafon[]> => ipcRenderer.invoke('directorias:listar'),
  listarSecciones: (): Promise<Seccion[]> => ipcRenderer.invoke('secciones:listar'),
  agregarDirectoria: (nombre: string): Promise<number> =>
    ipcRenderer.invoke('directorias:agregar', nombre),
  agregarSeccion: (directoriaId: number, nombre: string): Promise<number> =>
    ipcRenderer.invoke('secciones:agregar', directoriaId, nombre),
  // Subsecciones (migracion 020)
  listarSubsecciones: (): Promise<Subseccion[]> => ipcRenderer.invoke('subsecciones:listar'),
  agregarSubseccion: (seccionId: number, nombre: string): Promise<number> =>
    ipcRenderer.invoke('subsecciones:agregar', seccionId, nombre),
  listarCategorias: (): Promise<Categoria[]> => ipcRenderer.invoke('categorias:listar'),
  // Si hoy se reciben equipos o ya son los ultimos dias del ano (031)
  recibeEquipos: (): Promise<{ permitido: boolean; dias: number }> =>
    ipcRenderer.invoke('tickets:recibeEquipos'),
  // El N.º sale del reparto de la persona (lo busca el proceso principal)
  reservarNumeroTicket: (cedula: string): Promise<NumeroReservado> =>
    ipcRenderer.invoke('tickets:reservar', cedula),
  registrarTicket: (
    numero: number,
    cedula: string,
    telefono: string,
    descripcion: string,
    // null si la persona no deja el equipo en TICs
    equipo: DatosEquipo | null,
    // Codigo del sticker del equipo (migracion 022); '' si no aplica
    codigo: string,
    // Prioridad elegida (067); null: la del grado
    prioridad: PrioridadTicket | null = null
  ): Promise<TicketRegistrado> =>
    ipcRenderer.invoke(
      'tickets:registrar',
      numero,
      cedula,
      telefono,
      descripcion,
      equipo,
      codigo,
      prioridad
    ),
  // Prioridad de cada grado (067) y cambiarla (Administracion)
  prioridadesDeGrados: (): Promise<GradoPrioridad[]> => ipcRenderer.invoke('grados:prioridades'),
  cambiarPrioridadGrado: (id: number, nivel: NivelPrioridad): Promise<void> =>
    ipcRenderer.invoke('grados:cambiar-prioridad', id, nivel),

  // Atencion tecnica
  bandejaAtencion: (): Promise<BandejaAtencion> => ipcRenderer.invoke('atencion:bandeja'),
  plazos: (): Promise<Plazos> => ipcRenderer.invoke('atencion:plazos'),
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
  // tecnicoId solo si el ticket se archivo sin tecnico; si no, null
  reabrirTicket: (id: number, tecnicoId: number | null): Promise<void> =>
    ipcRenderer.invoke('atencion:reabrir', id, tecnicoId),
  equipoDevuelto: (id: number, datos: DatosDevolucion): Promise<void> =>
    ipcRenderer.invoke('atencion:devuelto', id, datos),

  // Consulta (solo lectura): todos los tickets de una persona
  ticketsDePersona: (cedula: string): Promise<TicketConsulta[]> =>
    ipcRenderer.invoke('consulta:persona', cedula),
  // Consulta (solo lectura): un ticket por su numero; null si no existe
  ticketPorNumero: (
    numero: number,
    anio: number,
    repartoId: number
  ): Promise<TicketConsulta | null> =>
    ipcRenderer.invoke('consulta:numero', numero, anio, repartoId),
  // Equipos por devolver: los archivados cuyo equipo ya se devolvio
  equiposDevueltos: (): Promise<TicketConsulta[]> => ipcRenderer.invoke('consulta:devueltos'),
  ticketsRecientes: (): Promise<TicketConsulta[]> => ipcRenderer.invoke('consulta:recientes'),
  ticketsDeEtapa: (etapa: EtapaSinSolucion): Promise<TicketsDeEtapa> =>
    ipcRenderer.invoke('consulta:etapa', etapa),

  // Bajas: los tickets dados de baja y dar de baja uno (ANULADO, con motivo)
  ticketsAnulados: (): Promise<TicketConsulta[]> => ipcRenderer.invoke('bajas:listar'),
  // Lo escrito sobre la hoja de trabajo (079), con las claves "x-<campo>-<id>"
  hojaOrden: (ids: number[]): Promise<Record<string, string>> =>
    ipcRenderer.invoke('hoja-orden:leer', ids),
  guardarHoja: (id: number, porTicket: Record<string, string>): Promise<void> =>
    ipcRenderer.invoke('hoja-orden:guardar', id, porTicket),
  anularTicket: (id: number, motivo: string): Promise<void> =>
    ipcRenderer.invoke('bajas:anular', id, motivo),

  // Reportes: los tickets entre dos fechas (ISO) y guardarlos en Excel o PDF (null si se cancela)
  ticketsReporte: (desde: string, hasta: string): Promise<TicketConsulta[]> =>
    ipcRenderer.invoke('reportes:tickets', desde, hasta),
  reporteExcel: (datos: DatosReporte): Promise<string | null> =>
    ipcRenderer.invoke('reportes:excel', datos),
  reportePdf: (datos: DatosReporte): Promise<string | null> =>
    ipcRenderer.invoke('reportes:pdf', datos),
  // Informe del mes o del trimestre en PDF (null si se cancela)
  informePdf: (datos: DatosInforme): Promise<string | null> =>
    ipcRenderer.invoke('reportes:informe', datos),
  // Informe tecnico de equipos en PDF; null si se cancela
  informeTecnicoPdf: (datos: DatosInformeTecnico): Promise<string | null> =>
    ipcRenderer.invoke('reportes:informe-tecnico', datos),
  // Las siglas del reparto de quien hace el informe, para llenarlas solas en la hoja (084)
  siglasPropias: (): Promise<SiglasPropias> => ipcRenderer.invoke('reportes:siglas-propias'),
  // El numero que tendria el proximo informe con esas siglas, por ejemplo FA-JI-H-2026-0001-O (084)
  proximoInformeTecnico: (siglas: string, anio: number): Promise<string> =>
    ipcRenderer.invoke('reportes:proximo-informe', siglas, anio),
  // Siglas del informe de cada reparto (084)
  siglasInforme: (): Promise<SiglasInforme[]> => ipcRenderer.invoke('reportes:siglas-informe'),
  guardarSiglasInforme: (reparto: number, siglas: string): Promise<string | null> =>
    ipcRenderer.invoke('reportes:guardar-siglas-informe', reparto, siglas),
  // Control de numeracion por reparto de un ano (auditorias)
  controlNumeracion: (anio: number): Promise<ControlNumeracion> =>
    ipcRenderer.invoke('reportes:control-numeracion', anio),
  // Ordenes de trabajo de uno o varios tickets en un PDF, con el formato de la hoja impresa
  // (null si se cancela)
  // La hoja de trabajo para verla y escribir los nombres de las firmas antes de imprimir
  vistaOrdenes: (ids: number[], editable = true, modificar = false): Promise<string> =>
    ipcRenderer.invoke('reportes:vista-ordenes', ids, editable, modificar),
  ordenesPdf: (ids: number[], firmas: FirmasOrden): Promise<string | null> =>
    ipcRenderer.invoke('reportes:ordenes', ids, firmas),
  // Escudo y logo de la FAE para el encabezado de la orden en pantalla
  logosOrden: (): Promise<LogosOrden> => ipcRenderer.invoke('orden:logos'),
  imagenBase: (clave: ClaveImagen): Promise<string> => ipcRenderer.invoke('imagen:obtener', clave),
  abrirArchivo: (ruta: string): Promise<string> => ipcRenderer.invoke('reportes:abrir', ruta),

  // Modificacion: traer una orden por su numero, corregir el trabajo realizado y reactivar (014)
  obtenerOrden: (id: number): Promise<TicketConsulta | null> =>
    ipcRenderer.invoke('modificacion:orden', id),
  corregirTrabajo: (id: number, trabajo: string, categoriaId: number): Promise<void> =>
    ipcRenderer.invoke('modificacion:corregir', id, trabajo, categoriaId),
  ponerCategoria: (id: number, categoriaId: number): Promise<void> =>
    ipcRenderer.invoke('modificacion:categoria', id, categoriaId),
  // Categoria, trabajo realizado y equipo en TICs de un ticket abierto, guardados juntos
  guardarAbierto: (id: number, cambios: CambiosAbierto): Promise<void> =>
    ipcRenderer.invoke('modificacion:guardar-abierto', id, cambios),
  reactivarTicket: (id: number, datos: DatosReactivar): Promise<void> =>
    ipcRenderer.invoke('modificacion:reactivar', id, datos),

  // Le dice al proceso principal si hay un ticket generado sin registrar (para avisar al cerrar)
  avisarTicketEnCurso: (numero: string | null): void => ipcRenderer.send('altas:en-curso', numero),
  // Igual para otro trabajo a medias (escalafon revisado sin aplicar): el texto del aviso
  avisarPendiente: (texto: string | null): void => ipcRenderer.send('pantalla:pendiente', texto),

  // Avisa cuando cualquier PC registra o cambia un ticket. Devuelve la funcion para dejar de escuchar.
  alCambiarTickets: (funcion: () => void): (() => void) => {
    const oyente = (): void => funcion()
    ipcRenderer.on('tickets:cambio', oyente)
    return () => ipcRenderer.removeListener('tickets:cambio', oyente)
  },

  // Botones de la barra de titulo: minimizar, maximizar o restaurar, y cerrar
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

  // Conexion con el servidor: si responde ahora, y aviso cuando se cae o vuelve
  estadoConexion: (): Promise<boolean> => ipcRenderer.invoke('conexion:estado'),
  // Si la base tiene la ultima migracion que necesita esta version (2026-12-10)
  estadoBase: (): Promise<EstadoBase> => ipcRenderer.invoke('base:estado'),
  panelConexiones: (): Promise<PanelConexiones> => ipcRenderer.invoke('conexiones:listar'),
  // Control de las PCs (072), solo el administrador maestro
  bloquearPc: (id: string, motivo: string): Promise<string> =>
    ipcRenderer.invoke('conexiones:bloquear', id, motivo),
  permitirPc: (id: string): Promise<string> => ipcRenderer.invoke('conexiones:permitir', id),
  eliminarPc: (id: string): Promise<string> => ipcRenderer.invoke('conexiones:eliminar', id),
  cerrarSesionPc: (id: string): Promise<string> =>
    ipcRenderer.invoke('conexiones:cerrar-sesion', id),
  alCerrarSesionRemota: (funcion: (motivo: CierreRemoto) => void): (() => void) => {
    const oyente = (_e: unknown, motivo: CierreRemoto): void => funcion(motivo)
    ipcRenderer.on('sesion:cerrada', oyente)
    return () => ipcRenderer.removeListener('sesion:cerrada', oyente)
  },
  copiarDiagnosticoConexiones: (): Promise<void> => ipcRenderer.invoke('conexiones:copiar'),
  // Restaurar el sistema (2026-11-18): solo en la PC servidor
  puedeRestaurar: (): Promise<boolean> => ipcRenderer.invoke('restaurar:disponible'),
  respaldosDisponibles: (): Promise<{ nombre: string; fecha: string; megas: number }[]> =>
    ipcRenderer.invoke('restaurar:respaldos'),
  abrirRestauracion: (desde: 'menu' | 'inicio'): Promise<void> =>
    ipcRenderer.invoke('restaurar:abrir', desde),
  respaldoUsb: (): Promise<void> => ipcRenderer.invoke('respaldo:usb'),
  cambiarFraseRespaldo: (clave: string, frase: string): Promise<FraseCambiada> =>
    ipcRenderer.invoke('respaldo:frase', clave, frase),
  programarRespaldo: (): Promise<void> => ipcRenderer.invoke('respaldo:programar'),
  revisarRespaldo: (): Promise<Revision> => ipcRenderer.invoke('respaldo:revisar'),
  // Registro de errores de esta PC (2026-11-19)
  anotarErrorPantalla: (donde: string, que: string): void =>
    ipcRenderer.send('registro:error', donde, que),
  registroErrores: (): Promise<EntradaRegistro[]> => ipcRenderer.invoke('registro:leer'),
  abrirCarpetaRegistros: (): Promise<void> => ipcRenderer.invoke('registro:abrirCarpeta'),
  // Configuracion inicial de la PC (2026-11-19)
  estadoConfiguracion: (): Promise<EstadoConfiguracion> =>
    ipcRenderer.invoke('configuracion:estado'),
  estadoInicioAutomatico: (): Promise<EstadoInicio> => ipcRenderer.invoke('inicio:estado'),
  tecnicosInicioAutomatico: (): Promise<Tecnico[]> => ipcRenderer.invoke('inicio:tecnicos'),
  entrarAutomaticamente: (datos: IngresoAutomatico): Promise<Sesion> =>
    ipcRenderer.invoke('inicio:entrar', datos),
  estadoServidorAutomatico: (): Promise<EstadoServidorAutomatico> =>
    ipcRenderer.invoke('inicio-servidor:estado'),
  activarServidorAutomatico: (): Promise<EstadoServidorAutomatico> =>
    ipcRenderer.invoke('inicio-servidor:activar'),
  desactivarServidorAutomatico: (): Promise<EstadoServidorAutomatico> =>
    ipcRenderer.invoke('inicio-servidor:desactivar'),
  probarConfiguracion: (datos: DatosConfiguracion): Promise<ResultadoConexion> =>
    ipcRenderer.invoke('configuracion:probar', datos),
  guardarConfiguracion: (datos: DatosConfiguracion): Promise<string> =>
    ipcRenderer.invoke('configuracion:guardar', datos),
  // Preparar una PC servidor nueva
  estadoPreparacion: (): Promise<EstadoPreparacion> => ipcRenderer.invoke('preparacion:estado'),
  avancePreparacion: (): Promise<AvancePreparacion | null> =>
    ipcRenderer.invoke('preparacion:avance'),
  elegirInstaladorPostgres: (): Promise<EstadoPreparacion> =>
    ipcRenderer.invoke('preparacion:elegir'),
  prepararServidor: (): Promise<ClavesServidor> => ipcRenderer.invoke('preparacion:preparar'),
  abrirTrasPreparar: (): Promise<void> => ipcRenderer.invoke('preparacion:abrir'),
  copiaParaClientes: (): Promise<string | null> => ipcRenderer.invoke('preparacion:copia'),
  alCambiarConexion: (funcion: (conectado: boolean) => void): (() => void) => {
    const oyente = (_e: unknown, conectado: boolean): void => funcion(conectado)
    ipcRenderer.on('conexion:cambio', oyente)
    return () => ipcRenderer.removeListener('conexion:cambio', oyente)
  },

  // Actualizar escalafon (migracion 021, solo administrador). elegirExcelEscalafon devuelve null si
  // se cancela la ventana de elegir archivo.
  elegirExcelEscalafon: (): Promise<CargaPreparada | null> =>
    ipcRenderer.invoke('escalafon:elegir'),
  cambiosEscalafon: (carga: number): Promise<CambioEscalafon[]> =>
    ipcRenderer.invoke('escalafon:cambios', carga),
  equiposLibresEscalafon: (carga: number): Promise<EquipoLibreEscalafon[]> =>
    ipcRenderer.invoke('escalafon:equipos-libres', carga),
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

// La pantalla solo ve window.api: una funcion por cada cosa que puede pedir, con su canal fijo.
// Antes tambien se exponia window.electron (de la plantilla), que deja enviar mensajes a cualquier
// canal; no lo usaba ninguna pantalla y se quito (seguridad, 2026-10-28). Con contextIsolation y
// sandbox activados (main/index.ts), este archivo solo puede usar el modulo 'electron'.
contextBridge.exposeInMainWorld('api', api)
