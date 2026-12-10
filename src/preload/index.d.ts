import type { CierreRemoto, PanelConexiones } from '../shared/conexiones'
import type { ConsultaEquipoTicket, PaginaEquipoTicket } from '../shared/seleccionEquipo'
import type { EstadoBase } from '../shared/versionBase'
import type {
  EstadoInicio,
  EstadoServidorAutomatico,
  IngresoAutomatico
} from '../shared/inicioAutomatico'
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

declare global {
  interface Window {
    api: {
      prepararHabilitacionSolicitantes: (filtro: FiltroHabilitacion) => Promise<VistaHabilitacion>
      habilitarLoteSolicitantes: (id: string, cedulas: string[]) => Promise<ResultadoHabilitacion>
      entrarUsuario: (cedula: string, clave: string) => Promise<Sesion>
      listarSolicitantes: () => Promise<UsuarioSolicitante[]>
      habilitarSolicitante: (cedula: string) => Promise<string>
      activarSolicitante: (id: number, activo: boolean) => Promise<void>
      quitarSolicitante: (id: number) => Promise<void>
      datosSolicitud: () => Promise<{ persona: Persona | null; equipos: Equipo[] }>
      registrarSolicitud: (datos: {
        clave: string
        telefono: string
        descripcion: string
        equipoId: number | null
        equipoNuevo?: string
        // Servicio sin equipo: 'red', 'impresora' u 'otro'
        servicio?: string
        // Si deja el equipo en TICs (solo con un equipo)
        dejaEquipo?: boolean
        // El equipo descrito: 'asignar' si ya esta en el inventario a nombre de otro
        equipoAccion?: 'registrar' | 'asignar'
      }) => Promise<TicketRegistrado>
      agregarUbicacionSolicitante: (
        tipo: 'directoria' | 'seccion' | 'subseccion',
        padreId: number | null,
        nombre: string
      ) => Promise<number>
      abrirOrdenSolicitante: (ruta: string) => Promise<string>
      resumenSolicitante: () => Promise<ResumenSolicitante>
      catalogosSolicitante: () => Promise<{
        directorias: ItemEscalafon[]
        secciones: Seccion[]
        subsecciones: Subseccion[]
      }>
      actualizarDatosSolicitante: (datos: {
        telefono: string
        correo: string
        directoriaId: number | null
        seccionId: number | null
        subseccionId: number | null
      }) => Promise<Persona | null>
      imprimirSolicitud: (id: number) => Promise<string | null>
      obtenerSesion: () => Promise<Sesion | null>
      estadoTecnico: (tecnicoId: number) => Promise<{ tieneClave: boolean }>
      entrarTecnico: (tecnicoId: number, clave: string) => Promise<Sesion>
      crearClaveTecnico: (tecnicoId: number, clave: string) => Promise<Sesion>
      entrarAdministrador: (usuario: string, clave: string) => Promise<Sesion>
      cerrarSesion: () => Promise<void>
      cambiarClave: (actual: string, nueva: string) => Promise<string>
      recuperarClave: (usuario: string, codigo: string, nueva: string) => Promise<string>
      listarUsuarios: () => Promise<{
        administradores: UsuarioAdministrador[]
        tecnicos: UsuarioTecnico[]
      }>
      repartoTrabajo: () => Promise<RepartoTrabajo | null>
      cambiarRepartoTrabajo: (
        rol: 'tecnico' | 'admin',
        id: number,
        repartoId: number | null
      ) => Promise<void>
      crearAdministrador: (usuario: string, nombre: string, maestro: boolean) => Promise<string>
      tipoAdministrador: (id: number, maestro: boolean) => Promise<void>
      firmasOrden: () => Promise<FirmasOrden>
      firmaInforme: () => Promise<FirmaInforme>
      datosInforme: () => Promise<DatosFijosInforme>
      informesEmitidos: () => Promise<InformeEmitido[]>
      recordarDatosInforme: (datos: DatosFijosInforme) => Promise<DatosFijosInforme>
      tecnicosFirmaInforme: () => Promise<TecnicoFirma[]>
      guardarFirmaInforme: (datos: FirmaInforme) => Promise<FirmaInforme>
      guardarFirmaOrden: (
        quien: 'supervisor' | 'jefe',
        nombre: string,
        cedula: string
      ) => Promise<FirmasOrden>
      estadoEncerado: () => Promise<EstadoEncerado>
      encerarSistema: (clave: string, motivo: string) => Promise<ResultadoEncerado>
      listarActividad: (
        desde: string,
        hasta: string,
        texto: string,
        rol: string
      ) => Promise<EntradaActividad[]>
      restablecerAdministrador: (id: number) => Promise<string>
      activarAdministrador: (id: number, activo: boolean) => Promise<void>
      desbloquearAdministrador: (id: number) => Promise<void>
      crearTecnico: (nombres: string, cedula: string) => Promise<number>
      restablecerTecnico: (id: number) => Promise<void>
      vincularCedulaTecnico: (id: number, cedula: string) => Promise<void>
      activarTecnico: (id: number, activo: boolean) => Promise<void>
      desbloquearTecnico: (id: number) => Promise<void>
      eliminarTecnico: (id: number, motivo: string) => Promise<void>
      tecnicosEliminados: () => Promise<TecnicoEliminado[]>
      plantillaInventario: () => Promise<string | null>
      abrirInventario: () => Promise<ArchivoInventario | null>
      prepararInventario: (
        repartoId: number,
        mapeo: Partial<Record<string, number>>,
        nombreFormato: string | null
      ) => Promise<CargaInventarioPreparada>
      aplicarInventario: (
        carga: number,
        mover: boolean,
        directorias: DirectoriaDeUnidad[]
      ) => Promise<VistaPreviaInventario>
      revisarCargaInventario: (carga: number) => Promise<RevisionCargaInventario>
      parqueDeRepartos: () => Promise<ParqueDeReparto[]>
      elegirResponsableInventario: (
        carga: number,
        fila: number,
        cedula: string | null
      ) => Promise<void>
      crearReparto: (nombre: string) => Promise<ItemEscalafon>
      descartarInventario: (carga: number) => Promise<void>
      cargasAnteriores: () => Promise<CargaAnterior[] | null>
      revisarDeshacerCarga: (carga: number) => Promise<RevisionDeshacer>
      deshacerCarga: (carga: number, motivo: string) => Promise<ResultadoDeshacer>
      listarPases: () => Promise<Pase[]>
      registrarPase: (datos: PaseNuevo) => Promise<number[]>
      entregarEquiposPase: (
        cedula: string,
        pase: number,
        equipos: EntregaPase[]
      ) => Promise<number[]>
      completarPase: (cedula: string, pase: number) => Promise<void>
      anularPase: (cedula: string, pase: number, motivo: string) => Promise<void>
      buscarEquipos: (
        texto: string,
        repartoId: number | null,
        responsable?: 'con' | 'sin' | null
      ) => Promise<Equipo[]>
      equiposSinResponsable: () => Promise<Equipo[]>
      equiposDePersona: (cedula: string) => Promise<Equipo[]>
      buscarEquiposParaTicket: (texto: string) => Promise<Equipo[]>
      elegirEquipoParaTicket: (consulta: ConsultaEquipoTicket) => Promise<PaginaEquipoTicket>
      registrarEquipo: (cedula: string, datos: DatosEquipoNuevo) => Promise<Equipo>
      equiposDelPanel: (busqueda: string, situacion: SituacionEquipo | null) => Promise<Equipo[]>
      resumenEquipos: (repartoId?: number | null) => Promise<ResumenEquipos>
      paginaParque: (consulta: ConsultaParque) => Promise<PaginaParque>
      consultarRastreo: () => Promise<PanelRastreo>
      completarUbicaciones: (propuestas: CompletarUbicacion[]) => Promise<number>
      completarUbicacionPersona: (cedula: string) => Promise<UbicacionCompletada | null>
      reemplazarEquipo: (datos: ReemplazoEquipo) => Promise<number[]>
      equipoDelPanel: (id: number) => Promise<Equipo>
      listarUbicaciones: () => Promise<ItemEscalafon[]>
      agregarUbicacion: (nombre: string) => Promise<number>
      ingresarEquipo: (ficha: FichaEquipoDatos, custodio: CustodioNuevo) => Promise<Equipo>
      editarEquipo: (id: number, ficha: FichaEquipoDatos) => Promise<Equipo>

      eliminarEquipo: (id: number, motivo: string) => Promise<string>
      moverEquipo: (
        id: number,
        tipo: TipoMovimiento,
        custodio: CustodioNuevo | null,
        motivo: string
      ) => Promise<number>
      movimientosEquipo: (id: number) => Promise<MovimientoEquipo[]>
      imprimirActa: (movimiento: number) => Promise<string | null>
      equiposExcel: (
        busqueda: string,
        situacion: SituacionEquipo | null,
        componente?: FiltroComponente | null,
        repartoId?: number | null
      ) => Promise<string | null>
      reporteEquipos: (
        formato: 'excel' | 'pdf',
        ids: number[],
        linea: string,
        columnas: string[]
      ) => Promise<string | null>
      asignarResponsable: (id: number, cedula: string) => Promise<void>
      historialEquipo: (id: number) => Promise<EventoEquipo[]>
      ticketsDeEquipo: (id: number) => Promise<TicketConsulta[]>
      equipoPorCodigo: (codigo: string) => Promise<Equipo | null>
      buscarPersona: (cedula: string) => Promise<Persona | null>
      buscarPersonasPorNombre: (nombre: string) => Promise<PersonaEncontrada[]>
      listarGrados: () => Promise<ItemEscalafon[]>
      listarRepartos: () => Promise<ItemEscalafon[]>
      actualizarPersona: (cedula: string, datos: DatosPersona) => Promise<number>
      guardarCorreo: (cedula: string, correo: string) => Promise<boolean>
      opcionesCorreo: (cedula: string) => Promise<string[]>
      opcionesCorreoSolicitante: () => Promise<string[]>
      listarDirectorias: () => Promise<ItemEscalafon[]>
      listarSecciones: () => Promise<Seccion[]>
      agregarDirectoria: (nombre: string) => Promise<number>
      agregarSeccion: (directoriaId: number, nombre: string) => Promise<number>
      listarSubsecciones: () => Promise<Subseccion[]>
      agregarSubseccion: (seccionId: number, nombre: string) => Promise<number>
      listarCategorias: () => Promise<Categoria[]>
      recibeEquipos: () => Promise<{ permitido: boolean; dias: number }>
      reservarNumeroTicket: (cedula: string) => Promise<NumeroReservado>
      registrarTicket: (
        numero: number,
        cedula: string,
        telefono: string,
        descripcion: string,
        equipo: DatosEquipo | null,
        codigo: string,
        prioridad?: PrioridadTicket | null
      ) => Promise<TicketRegistrado>
      prioridadesDeGrados: () => Promise<GradoPrioridad[]>
      cambiarPrioridadGrado: (id: number, nivel: NivelPrioridad) => Promise<void>

      // Atencion tecnica
      bandejaAtencion: () => Promise<BandejaAtencion>
      plazos: () => Promise<Plazos>
      historialTicket: (id: number) => Promise<EventoHistorial[]>
      listarTecnicos: () => Promise<Tecnico[]>
      agregarTecnico: (nombres: string) => Promise<number>
      archivarVencidos: () => Promise<number>
      tomarTicket: (id: number, tecnicoId: number) => Promise<void>
      solucionarTicket: (id: number, datos: DatosSolucion) => Promise<void>
      ponerEnEspera: (id: number, motivo: string) => Promise<void>
      retomarTicket: (id: number, equipo?: DatosRetomar | null) => Promise<void>
      reabrirTicket: (id: number, tecnicoId: number | null) => Promise<void>
      equipoDevuelto: (id: number, datos: DatosDevolucion) => Promise<void>
      // Consulta (solo lectura): todos los tickets de una persona
      ticketsDePersona: (cedula: string) => Promise<TicketConsulta[]>
      // Modificacion (014)
      obtenerOrden: (id: number) => Promise<TicketConsulta | null>
      corregirTrabajo: (id: number, trabajo: string, categoriaId: number) => Promise<void>
      ponerCategoria: (id: number, categoriaId: number) => Promise<void>
      guardarAbierto: (id: number, cambios: CambiosAbierto) => Promise<void>
      reactivarTicket: (id: number, datos: DatosReactivar) => Promise<void>
      // Consulta (solo lectura): un ticket por su numero; null si no existe
      ticketPorNumero: (
        numero: number,
        anio: number,
        repartoId: number
      ) => Promise<TicketConsulta | null>
      equiposDevueltos: () => Promise<TicketConsulta[]>
      ticketsRecientes: () => Promise<TicketConsulta[]>
      ticketsDeEtapa: (etapa: EtapaSinSolucion) => Promise<TicketsDeEtapa>
      // Bajas
      ticketsAnulados: () => Promise<TicketConsulta[]>

      hojaOrden: (ids: number[]) => Promise<Record<string, string>>
      guardarHoja: (id: number, porTicket: Record<string, string>) => Promise<void>
      anularTicket: (id: number, motivo: string) => Promise<void>
      // Reportes
      ticketsReporte: (desde: string, hasta: string) => Promise<TicketConsulta[]>
      reporteExcel: (datos: DatosReporte) => Promise<string | null>
      reportePdf: (datos: DatosReporte) => Promise<string | null>
      informePdf: (datos: DatosInforme) => Promise<string | null>
      informeTecnicoPdf: (datos: DatosInformeTecnico) => Promise<string | null>
      siglasPropias: () => Promise<SiglasPropias>
      proximoInformeTecnico: (siglas: string, anio: number) => Promise<string>
      siglasInforme: () => Promise<SiglasInforme[]>
      guardarSiglasInforme: (reparto: number, siglas: string) => Promise<string | null>
      vistaOrdenes: (ids: number[], editable?: boolean, modificar?: boolean) => Promise<string>
      controlNumeracion: (anio: number) => Promise<ControlNumeracion>
      ordenesPdf: (ids: number[], firmas: FirmasOrden) => Promise<string | null>
      logosOrden: () => Promise<LogosOrden>
      imagenBase: (clave: ClaveImagen) => Promise<string>
      abrirArchivo: (ruta: string) => Promise<string>

      avisarTicketEnCurso: (numero: string | null) => void
      avisarPendiente: (texto: string | null) => void
      alCambiarTickets: (funcion: () => void) => () => void
      botonVentana: (accion: 'minimizar' | 'maximizar' | 'cerrar') => void
      ventanaMaximizada: () => Promise<boolean>
      alCambiarVentana: (funcion: (maximizada: boolean) => void) => () => void
      listarAvisos: () => Promise<AvisoCampana[]>
      estadoConexion: () => Promise<boolean>
      estadoBase: () => Promise<EstadoBase>
      panelConexiones: () => Promise<PanelConexiones>
      bloquearPc: (id: string, motivo: string) => Promise<string>
      permitirPc: (id: string) => Promise<string>
      eliminarPc: (id: string) => Promise<string>
      cerrarSesionPc: (id: string) => Promise<string>
      alCerrarSesionRemota: (funcion: (motivo: CierreRemoto) => void) => () => void
      copiarDiagnosticoConexiones: () => Promise<void>
      puedeRestaurar: () => Promise<boolean>
      respaldosDisponibles: () => Promise<{ nombre: string; fecha: string; megas: number }[]>
      abrirRestauracion: (desde: 'menu' | 'inicio') => Promise<void>
      respaldoUsb: () => Promise<void>
      cambiarFraseRespaldo: (clave: string, frase: string) => Promise<FraseCambiada>
      programarRespaldo: () => Promise<void>
      revisarRespaldo: () => Promise<Revision>
      anotarErrorPantalla: (donde: string, que: string) => void
      registroErrores: () => Promise<EntradaRegistro[]>
      abrirCarpetaRegistros: () => Promise<void>
      estadoConfiguracion: () => Promise<EstadoConfiguracion>
      estadoInicioAutomatico: () => Promise<EstadoInicio>
      tecnicosInicioAutomatico: () => Promise<Tecnico[]>
      entrarAutomaticamente: (datos: IngresoAutomatico) => Promise<Sesion>
      estadoServidorAutomatico: () => Promise<EstadoServidorAutomatico>
      activarServidorAutomatico: () => Promise<EstadoServidorAutomatico>
      desactivarServidorAutomatico: () => Promise<EstadoServidorAutomatico>
      probarConfiguracion: (datos: DatosConfiguracion) => Promise<ResultadoConexion>
      guardarConfiguracion: (datos: DatosConfiguracion) => Promise<string>
      estadoPreparacion: () => Promise<EstadoPreparacion>
      avancePreparacion: () => Promise<AvancePreparacion | null>
      elegirInstaladorPostgres: () => Promise<EstadoPreparacion>
      prepararServidor: () => Promise<ClavesServidor>
      abrirTrasPreparar: () => Promise<void>
      copiaParaClientes: () => Promise<string | null>
      alCambiarConexion: (funcion: (conectado: boolean) => void) => () => void
      // Actualizar escalafon (021)
      elegirExcelEscalafon: () => Promise<CargaPreparada | null>
      cambiosEscalafon: (carga: number) => Promise<CambioEscalafon[]>
      equiposLibresEscalafon: (carga: number) => Promise<EquipoLibreEscalafon[]>
      aplicarEscalafon: (carga: number, confirmarPocos: boolean) => Promise<VistaPreviaEscalafon>
      descartarEscalafon: (carga: number) => Promise<void>
      cargasEscalafon: () => Promise<CargaEscalafon[]>
      detalleCargaEscalafon: (carga: number) => Promise<CambioEscalafon[]>
      recordatorioEscalafon: () => Promise<RecordatorioEscalafon>
    }
  }
}
