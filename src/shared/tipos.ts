// Tipos que comparten el proceso principal, el preload y la pantalla

// Quien entro a la app (migracion 017). Tecnico: ve "Ingreso de tickets". Administrador: todo.
export interface Sesion {
  rol: 'tecnico' | 'admin' | 'usuario'
  // Tecnico: id en tecnicos. Administrador: id en administradores.
  id: number
  nombre: string
  // Solo administrador: su usuario, y si todavia usa la clave temporal (migracion 018)
  usuario?: string
  claveTemporal?: boolean
  cedula?: string
  // Solo administrador (057): el maestro maneja administradores y Backup y restauracion
  maestro?: boolean
}

// Reparto en el que trabaja una cuenta de TICs (076)
export interface RepartoTrabajo {
  id: number
  sigla: string
}

export interface UsuarioSolicitante {
  id: number
  cedula: string
  nombre: string
  repartoId: number
  reparto: string
  directoriaId: number | null
  directoria: string | null
  vigente: boolean
  activo: boolean
  claveTemporal: boolean
  bloqueado: boolean
}

export type FiltroHabilitacion =
  | { tipo: 'individual'; cedula: string }
  | { tipo: 'reparto'; repartoId: number }
  | { tipo: 'directoria'; directoriaId: number | null }
  | { tipo: 'todos' }

export interface CandidatoSolicitante {
  cedula: string
  nombre: string
  reparto: string
  directoria: string | null
  tieneCuenta: boolean
  activo: boolean | null
}

export interface VistaHabilitacion {
  id: string
  personas: CandidatoSolicitante[]
}

export interface ResultadoHabilitacion {
  creadas: number
  existentes: number
  noVigentes: number
}

// Pantalla "Usuarios y claves" (migracion 032): lo que se ve de cada usuario. Nunca la clave.
// Encerar el sistema (061): lo que se borraria y si ya esta bloqueado por el uso real
export interface EstadoEncerado {
  tickets: number
  tecnicos: number
  informes: number
  bloqueado: boolean
  // Solo en la PC servidor se puede sacar el respaldo de antes
  enServidor: boolean
  // Quien va a encerar (especificacion UX, 2026-11-30): se muestra y queda en el registro
  responsable: { nombre: string; usuario: string | null; pc: string; ip: string | null }
}

// Resultado de encerar: la ruta del respaldo de antes, o null si fue desde una PC cliente
export interface ResultadoEncerado {
  respaldo: string | null
}

// Registro de actividad (058): un ingreso o una accion de alguien
export interface EntradaActividad {
  fecha: string
  rol: 'tecnico' | 'admin' | 'usuario'
  usuario: string
  pc: string | null
  accion: string
  detalle: string | null
  // 066: nombre real, credencial (usuario del administrador o cedula) e IP; null en filas viejas
  nombre?: string | null
  cedula?: string | null
  ip?: string | null
}

export interface UsuarioAdministrador {
  id: number
  usuario: string
  nombre: string
  activo: boolean
  bloqueado: boolean
  claveTemporal: boolean
  ultimoIngreso: string | null
  maestro: boolean
  // Reparto de trabajo (076): el tecnico lo toma de su cedula salvo que el maestro ponga otro
  repartoId: number | null
  reparto: string | null
  repartoDelEscalafon: boolean
}

// Tecnico eliminado dejando registro (migracion 070)
export interface TecnicoEliminado {
  id: number
  nombres: string
  eliminadoEn: string
  eliminadoPor: string | null
  motivo: string | null
  // Tickets que tiene a su nombre (siguen con el)
  tickets: number
}

export interface UsuarioTecnico {
  id: number
  nombres: string
  activo: boolean
  tieneClave: boolean
  bloqueado: boolean
  ultimoIngreso: string | null
  // Su cedula del escalafon (056) y el correo de esa persona (045): salen en la orden de trabajo
  cedula: string | null
  correo: string | null
  // Reparto de trabajo (076): el tecnico lo toma de su cedula salvo que el maestro ponga otro
  repartoId: number | null
  reparto: string | null
  repartoDelEscalafon: boolean
}

// Control de equipos (migraciones 033 y 035)
export interface Equipo {
  // Numero del equipo en la base (035); el codigo del bien (sticker) puede faltar
  id: number
  codigo: string | null
  repartoId: number
  reparto: string
  responsableCedula: string | null
  // Grado y nombre del responsable segun el escalafon; null si no tiene
  responsable: string | null
  // El responsable como vino en el archivo del inventario
  responsableTexto: string | null
  serial: string | null
  marca: string | null
  modelo: string | null
  nombre: string | null
  mac: string | null
  ip: string | null
  sistema: string | null
  almacenamiento: string | null
  procesador: string | null
  memoria: string | null
  ubicacion: string | null
  area: string | null
  // Tipo (ESCRITORIO, LAPTOP...) y propiedad (INSTITUCIONAL o PERSONAL), desde la 037
  tipo: string | null
  propiedad: 'INSTITUCIONAL' | 'PERSONAL'
  // Directoria y seccion del equipo (036), por su nombre; null si no se reconocieron
  directoria: string | null
  seccion: string | null
  // Columnas del archivo que no se relacionaron con ningun dato (035): {"titulo": "valor"}
  otros: Record<string, string> | null
  estado: 'ACTIVO' | 'BAJA'
  actualizadoEn: string
  // Panel de equipos (041 y 042): usuario de Windows y correo de quien lo usa, el lugar si el
  // custodio es un lugar, si esta en reparacion, el custodio en palabras y la situacion calculada
  usuario: string | null
  correo: string | null
  ubicacionId: number | null
  enReparacion: boolean
  custodio: string | null
  situacion: SituacionEquipo
  directoriaId: number | null
  seccionId: number | null
  // Codigo que genera el sistema para cada equipo, "TIC-00001" (043); conexion y Directorio Activo
  codigoTic: string
  conexion: 'CABLE' | 'WIFI' | 'SIN RED' | null
  directorioActivo: 'AGREGADO' | 'PENDIENTE' | null
  // TAG de OCS Inventory: la cedula de quien usa el equipo (045)
  tag: string | null
}

// Panel de equipos (migracion 041)
export type SituacionEquipo =
  'CON RESPONSABLE' | 'EN BODEGA' | 'EN REPARACIÓN' | 'SIN CUSTODIO' | 'BAJA'
export const SITUACIONES_EQUIPO: SituacionEquipo[] = [
  'CON RESPONSABLE',
  'EN BODEGA',
  'EN REPARACIÓN',
  'SIN CUSTODIO',
  'BAJA'
]

export type TipoMovimiento =
  'INGRESO' | 'CAMBIO DE CUSTODIO' | 'A BODEGA' | 'A REPARACIÓN' | 'REPARADO' | 'BAJA'

// El custodio de un equipo: una persona del escalafon, una escrita a mano o un lugar
export type CustodioNuevo =
  { cedula: string } | { nombre: string; repartoId?: number | null } | { ubicacionId: number }

export interface MovimientoEquipo {
  id: number
  fecha: string
  tipo: TipoMovimiento
  deCustodio: string | null
  deCedula: string | null
  aCustodio: string | null
  aCedula: string | null
  motivo: string | null
  usuario: string
  pc: string | null
}

// Cuantos equipos hay en cada situacion (las cifras de arriba del panel)
export type ResumenEquipos = Record<SituacionEquipo, number> & { total: number }

// La ficha del equipo como se escribe en el formulario (042)
export interface FichaEquipoDatos {
  codigo: string
  serial: string
  nombre: string
  usuario: string
  correo: string
  tipo: string
  propiedad: 'INSTITUCIONAL' | 'PERSONAL'
  marca: string
  modelo: string
  mac: string
  ip: string
  almacenamiento: string
  memoria: string
  procesador: string
  sistema: string
  // CABLE, WIFI, SIN RED o vacio; AGREGADO, PENDIENTE o vacio (043)
  conexion: string
  directorioActivo: string
  repartoId: number | null
  directoriaId: number | null
  seccionId: number | null
}

export interface EventoEquipo {
  fecha: string
  nota: string
  cambios: Record<string, { antes: unknown; despues: unknown }> | null
  pc: string | null
}

// Cuantos equipos en uso tiene cada reparto (2026-12-10): para ver en los selectores de reparto
// cuales tienen su parque cargado y cuales estan vacios
export interface ParqueDeReparto {
  id: number
  nombre: string
  equipos: number
}

// Lo que el administrador decide antes de aplicar una carga del parque (085)
export interface RevisionCargaInventario {
  // Responsables por confirmar: el texto del archivo y las personas posibles
  dudosos: {
    fila: number
    texto: string | null
    candidatos: { cedula: string; nombre: string; motivo: string }[]
    elegida: string | null
  }[]
  // Unidades del archivo que no son una directoria conocida del reparto, con la abreviatura
  // propuesta y las directorias que ya hay para elegir una
  unidades: { texto: string; filas: number; propuesta: string }[]
  directorias: { id: number; nombre: string; propia: boolean }[]
  // Equipos sin codigo, serie, MAC, nombre ni IP que entran como nuevos
  sinIdentificar: number
}

// La directoria decidida para una unidad del archivo: crear una del reparto con ese nombre, usar una
// que ya existe, o nada (no se pone)
export interface DirectoriaDeUnidad {
  texto: string
  nombre?: string
  directoriaId?: number
}

export interface VistaPreviaInventario {
  carga: number
  filasValidas: number
  nuevos: number
  actualizados: number
  sinCambios: number
  sinResponsable: number
  // Filas con error, contando las que resultaron ser un equipo repetido (035)
  filasConError: number
  // Equipos sin numero de serie (equipos viejos o clones que no lo tienen grabado)
  sinSerie: number
  // Equipos con la directoria reconocida, y personas sin directoria en el escalafon a las que se
  // les completa con la de su equipo (036)
  conDirectoria: number
  completanDirectoria: number
  // Equipos del reparto que ya estaban y no vienen en el archivo (no se tocan)
  noAparecen: number
  // Desde la 071: equipos que estan en otro reparto (solo se mueven si se confirma), los que tienen
  // otro custodio (se conserva) y los dados de baja (no se cambian)
  deOtroReparto: number
  custodioDistinto: number
  deBaja: number
}

export interface CambioInventario {
  // La fila del archivo y como se reconoce el equipo (codigo, serie, MAC o nombre)
  fila: number
  equipo: string
  accion: 'NUEVO' | 'ACTUALIZADO' | 'SIN CAMBIOS'
  detalle: string | null
  responsableCedula: string | null
  responsableTexto: string | null
  // El reparto donde esta el equipo, si no es el de la carga
  otroReparto: string | null
  // La persona que dice el archivo, si el equipo ya tiene otro custodio
  custodioDistinto: string | null
  deBaja: boolean
}

export interface ErrorInventario {
  fila: number
  equipo: string
  motivo: string
}

// Un equipo que se registra desde Altas porque no esta en el inventario (037). Todo opcional.
export interface DatosEquipoNuevo {
  codigo: string
  serial: string
  // Nombre del equipo en la red (el que trae OCS): asi se reconoce en la proxima carga
  nombre: string
  tipo: string
  propiedad: 'INSTITUCIONAL' | 'PERSONAL'
  marca: string
  modelo: string
  procesador: string
  memoria: string
  almacenamiento: string
  sistema: string
  ip: string
  mac: string
  // Reparto (inventario) del equipo, desde la 054. Vacio o sin poner: el de la persona
  reparto_id?: string
}

// El archivo del inventario recien leido, para relacionar sus columnas (035). El archivo queda en
// el proceso principal hasta que se prepara la carga.
export interface ArchivoInventario {
  archivo: string
  // Los titulos de las columnas; las que no tienen titulo se llaman "Columna N"
  titulos: string[]
  // Hasta 3 valores de ejemplo de cada columna
  ejemplos: string[][]
  filas: number
  // A que columna va cada dato: el del formato guardado que encaja, o el que se sugiere por titulos
  mapeo: Partial<Record<string, number>>
  // El nombre del formato guardado que se uso, o null si se sugirio por los titulos
  formato: string | null
}

export interface CargaInventarioPreparada {
  archivo: string
  // El formato que se guardo con esta carga, o null
  formatoGuardado: string | null
  reparto: string
  vistaPrevia: VistaPreviaInventario
  cambios: CambioInventario[]
  // Las filas con error (hasta MAX_ERRORES_ESCALAFON) y cuantas hubo en total
  errores: ErrorInventario[]
  totalErrores: number
}

// Datos del escalafon que se muestran en el ticket
export interface Persona {
  cedula: string
  nombres: string
  gradoId: number
  grado: string
  repartoId: number
  reparto: string
  // null si el escalafon no lo tiene o es invalido: el registro lo pide
  telefono: string | null
  // Directoria y seccion (migracion 015); null si todavia no se le asignaron
  directoriaId: number | null
  directoria: string | null
  seccionId: number | null
  seccion: string | null
  // Subseccion (migracion 020); null si no tiene
  subseccionId: number | null
  subseccion: string | null
  // Correo institucional (045); null si no lo tiene. El escalafon no lo trae: se llena desde la
  // ficha de sus equipos o en Altas, y sale en la orden de trabajo
  correo: string | null
  // false si ya no consta en el escalafon (migracion 021): no puede generar tickets, pero sus
  // tickets viejos se siguen consultando
  vigente: boolean
}

// Resultado de "Buscar por nombre" (para quien no sabe la cedula)
export interface PersonaEncontrada {
  cedula: string
  nombres: string
  grado: string
  reparto: string
  vigente: boolean
}

// Cuantas personas muestra como maximo "Buscar por nombre"
export const MAX_ENCONTRADOS = 20

// Grado o reparto, para elegirlos en Altas si cambiaron (migracion 009)
export interface ItemEscalafon {
  id: number
  nombre: string
}

// Seccion de una directoria (migracion 015)
export interface Seccion extends ItemEscalafon {
  directoriaId: number
}

// Subseccion de una seccion (migracion 020)
export interface Subseccion extends ItemEscalafon {
  seccionId: number
}

// Lo que se guarda con "Actualizar datos" en Altas (migraciones 009 y 015)
export interface DatosPersona {
  gradoId: number
  repartoId: number
  telefono: string
  directoriaId: number | null
  seccionId: number | null
  subseccionId: number | null
}

// Categoria del problema: Red, Soporte o Mantenimiento (migracion 012)
export interface Categoria {
  id: number
  nombre: string
  // Que entra en la categoria (migracion 069); null en las antiguas
  alcance: string | null
}

// Equipo que la persona deja en TICs al registrar el ticket (migracion 010)
export interface DatosEquipo {
  // Quien deja el equipo: el solicitante u otra persona ("GRADO NOMBRES" si consta en el
  // escalafon), con su cedula (migracion 025)
  entregadoPor: string
  entregadoCedula: string
  modelo: string
}

// Lo que devuelve la base al guardar un ticket
// Inicio del portal de solicitantes (2026-12-02): sus ordenes por estado y sus equipos
export interface ResumenSolicitante {
  esperando: number
  atendiendo: number
  enEspera: number
  solucionadasAnio: number
  equipos: number
  // Sus ultimas ordenes, la mas nueva primero
  ordenes: OrdenSolicitante[]
}

export interface OrdenSolicitante {
  id: number
  anio: number
  numero: number
  sigla: string | null
  creadoEn: string
  estadoId: number
  estado: string
  descripcion: string
  equipoCodigo: string | null
  // Quien lo atiende (2026-12-03): "SIENDO ATENDIDO POR ..."
  tecnico: string | null
}

export interface TicketRegistrado {
  id: number
  numero: number
  anio: number
  // Siglas del reparto del N.º (063)
  sigla: string
  creadoEn: string
}

// Numero apartado al presionar "Generar ticket" (003 y 034): id interno y el N.º del ano
export interface NumeroReservado {
  id: number
  numero: number
  anio: number
  // Siglas del reparto del N.º (063)
  sigla: string
}

// Estados del ticket (tabla estados, migracion 001)
export const ESTADOS = {
  PENDIENTE: 1,
  EN_PROCESO: 2,
  EN_ESPERA: 3,
  ARCHIVADO: 4,
  SOLUCIONADO: 5,
  ANULADO: 6,
  // Final: archivado que cumplio los 30 dias y los 3 meses sin solucion (migracion 029)
  NO_SOLUCIONADO: 7
} as const

// Listas de Consulta de incidencias (029): EN ESPERA (sus 30 dias), ARCHIVADO (sus 3 meses) y los
// ya cerrados como NO SOLUCIONADO
export type EtapaSinSolucion = 'espera' | 'archivados' | 'cerrados'

// Los plazos configurados en la base (migraciones 001 y 029)
export interface Plazos {
  diasEspera: number
  diasRepuesto: number
  mesesArchivado: number
  // Para atender un PENDIENTE o EN PROCESO sin equipo en TICs (solo avisa que esta atrasado)
  diasAtencion: number
}

export interface TicketsDeEtapa extends Plazos {
  tickets: TicketConsulta[]
}

// "Llego el repuesto" con el equipo ya devuelto (029): quien lo trae de nuevo y el modelo
export interface DatosRetomar {
  entregadoPor: string
  entregadoCedula: string | null
  modelo: string
}

export interface Tecnico {
  id: number
  nombres: string
}

// Ticket como lo ve el tecnico en Atencion tecnica
export interface TicketAtencion {
  // id interno (no se reinicia); el que se muestra es numero/anio
  id: number
  // N.º del ticket dentro de su ano (migracion 034): se muestra "001/2027"
  numero: number
  anio: number
  // Siglas del reparto del que salio el N.º (063): "BAMAS-001/2027"
  sigla: string
  creadoEn: string
  estadoId: number
  estado: string
  cedula: string
  solicitante: string
  reparto: string
  telefono: string
  descripcion: string
  tecnicoId: number | null
  tecnico: string | null
  motivoEspera: string | null
  enEsperaDesde: string | null
  equipoRecibidoEn: string | null
  archivadoEn: string | null
  // Quien dejo el equipo y el modelo (Altas, migracion 010)
  equipoEntregadoPor: string | null
  equipoModelo: string | null
  // Identificador TIC del equipo; los tickets anteriores pueden conservar el codigo del bien.
  equipoCodigo: string | null
  // Cedula de quien dejo el equipo (migracion 025); null en los tickets anteriores
  equipoEntregadoCedula: string | null
  // Cuando se devolvio el equipo sin solucion (008); desde la 029 tambien EN ESPERA
  equipoDevueltoEn: string | null
  // Trabajo realizado: el que se va anotando en Modificacion mientras esta abierto;
  // al solucionar en Atencion, el campo empieza con el
  solucion: string | null
  // Prioridad (067): 1 Baja, 2 Media, 3 Alta, 4 Critica; sale del grado del solicitante y el
  // tecnico la puede cambiar. casoPrioritario: marcado como urgente (siempre Critica)
  prioridad: NivelPrioridad
  casoPrioritario: boolean
}

// Niveles de prioridad (067), del menos al mas urgente
export type NivelPrioridad = 1 | 2 | 3 | 4
export const NIVELES_PRIORIDAD: { nivel: NivelPrioridad; nombre: string }[] = [
  { nivel: 1, nombre: 'Baja' },
  { nivel: 2, nombre: 'Media' },
  { nivel: 3, nombre: 'Alta' },
  { nivel: 4, nombre: 'Crítica' }
]
export const nombrePrioridad = (nivel: number): string =>
  NIVELES_PRIORIDAD.find((n) => n.nivel === nivel)?.nombre ?? 'Baja'

// Prioridad de cada grado (067), para Altas y para ajustarla en Administracion
export interface GradoPrioridad {
  id: number
  nombre: string
  prioridad: NivelPrioridad
  // Personas vigentes del escalafon con ese grado
  personas: number
}

// Prioridad elegida en Altas o corregida en Modificacion
export interface PrioridadTicket {
  nivel: NivelPrioridad
  casoPrioritario: boolean
}

// Lo que necesita la bandeja: los tickets abiertos y los plazos configurados
export interface BandejaAtencion extends Plazos {
  tickets: TicketAtencion[]
}

export interface EventoHistorial {
  fecha: string
  estado: string
  tecnico: string | null
  nota: string | null
  pc: string | null
}

// Aviso de la campana del HelpDesk: por ahora, solo equipos que hay que devolver.
// Se quita solo al marcar "Equipo devuelto".
export interface AvisoCampana {
  ticketId: number
  numero: number
  anio: number
  sigla: string
  solicitante: string
  descripcion: string
  // Cuando se archivo (se cumplio el plazo)
  fecha: string
}

// Ticket como se ve en Consulta (solo lectura): todo lo que tiene la orden de trabajo
export interface TicketConsulta extends TicketAtencion {
  // El id de la categoria, para corregirla en Modificacion (038); null si todavia no tiene
  categoriaId: number | null
  categoria: string | null
  fallaEncontrada: string | null
  solucion: string | null
  motivoAnulacion: string | null
  equipoModelo: string | null
  equipoEntregadoPor: string | null
  equipoDevueltoEn: string | null
  motivoDevolucion: string | null
  // Quien se llevo el equipo al solucionar (migracion 013) o al devolverlo, y su cedula (025)
  equipoRetiradoPor: string | null
  equipoRetiradoCedula: string | null
  // Cuando paso a SOLUCIONADO, del historial (el ultimo, si se reabrio); null si no se soluciono.
  // Lo usa el informe del mes y del trimestre para el tiempo promedio
  solucionadoEn: string | null
  // Cuando se empezo a atender: la primera vez que dejo PENDIENTE sin anularse (a EN PROCESO, EN
  // ESPERA o directo a SOLUCIONADO), del historial; null si nunca se atendio. Para el informe
  // del mes y del trimestre
  atendidoEn: string | null
  // Para la hoja de trabajo impresa (OrdenTrabajo.docx): donde trabaja la persona (015) y la cedula
  // del tecnico, y el correo de la persona (045; la hoja nueva lo muestra, 2026-11-19)
  directoria: string | null
  seccion: string | null
  tecnicoCedula: string | null
  correo: string | null
  // Correo del tecnico: el de su cedula en el escalafon (un solo correo por persona)
  tecnicoCorreo: string | null
}

// Lo que se guarda junto de un ticket abierto en Modificacion, con un solo
// "Guardar cambios". null en cada parte: esa parte no cambia.
export interface CambiosAbierto {
  categoriaId: number | null
  // El trabajo realizado anotado; '' lo borra
  trabajo: string | null
  // Si dejo el equipo en TICs (solo PENDIENTE o EN PROCESO): quien lo deja y el modelo, o
  // { dejo: false } si no lo dejo
  equipo: { dejo: true; datos: DatosEquipo } | { dejo: false } | null
  // Prioridad y caso prioritario (067); null si no cambia. Opcional para las pantallas anteriores
  prioridad?: PrioridadTicket | null
}

// Datos para reactivar un ARCHIVADO o un SOLUCIONADO desde Modificacion (migracion 014)
export interface DatosReactivar {
  motivo: string
  // Solo si el ticket no tiene tecnico; si no, null
  tecnicoId: number | null
  // Solo si el equipo ya salio de TICs y la persona lo trae de nuevo; si no, null
  entregadoPor: string | null
  entregadoCedula: string | null
  modelo: string | null
}

// Datos para solucionar: el tecnico es obligatorio si el ticket todavia estaba PENDIENTE
export interface DatosSolucion {
  tecnicoId: number | null
  categoriaId: number
  falla: string
  solucion: string
  // Quien se lleva el equipo, si esta en TICs (migracion 013), y su cedula (025). null si no hay
  // equipo.
  retiradoPor: string | null
  retiradoCedula: string | null
}

// "Equipo devuelto" de un archivado: el motivo y quien se lleva el equipo con su cedula (025)
export interface DatosDevolucion {
  motivo: string
  retiradoPor: string
  retiradoCedula: string
}

// Reportes: los tickets que se ven en la tabla y una linea con los filtros usados, para el archivo
export interface DatosReporte {
  filtros: string
  tickets: TicketConsulta[]
}

// Informe del mes o del trimestre para el PDF (2026-11-03): la pantalla ya hizo las cuentas y
// manda los textos tal como se ven
// Control de numeracion por reparto (2026-11-30, para auditorias)
export interface ControlNumeracion {
  anio: number
  // Por reparto: ultimo N.o dado, tickets registrados, reservas sin usar y faltantes sin explicacion
  repartos: {
    sigla: string
    ultimo: number
    registrados: number
    sinUsar: number
    sinExplicacion: number
  }[]
  // Cada N.o reservado que no se registro: de que PC y cuando
  sinUsar: { sigla: string; anio: number; numero: number; pc: string; reservadoEn: string }[]
}

export interface DatosInforme {
  titulo: string
  periodo: string
  // ayuda: que cuenta la cifra, en una linea
  cifras: { titulo: string; valor: string; ayuda?: string }[]
  tablas: { titulo: string; columnas: string[]; filas: string[][] }[]
}

// Logos del encabezado de la orden de trabajo, como direcciones data: ('' si no hay)
export interface LogosOrden {
  logo: string
  marcaAgua: string
}

// Cuantas ordenes de trabajo se imprimen a la vez como maximo (un PDF de una hoja por ticket)
export const MAX_ORDENES = 1000

// Actualizar escalafon (migracion 021)
// Resumen de una carga antes de aplicarla (y lo que se hizo al aplicarla)
export interface VistaPreviaEscalafon {
  carga: number
  filasValidas: number
  vigentesActuales: number
  // El Excel trae menos del 80 % del personal vigente: hay que confirmar que esta completo
  pocos: boolean
  nuevos: number
  actualizados: number
  reactivados: number
  sinCambios: number
  noVigentes: number
  eliminados: number
  // Equipos que quedan sin responsable (081): de quien ya no consta o cambia de reparto
  equiposLibres?: number
  gradosNuevos: string[]
  repartosNuevos: string[]
}

// Una fila del Excel que no se carga, con su numero de fila y el motivo
export interface ErrorEscalafon {
  fila: number
  cedula: string
  // Del archivo o, si ahi falta, de la base
  nombres: string
  motivo: string
}

// Un equipo que queda sin responsable con una carga del escalafon (081)
export interface EquipoLibreEscalafon {
  equipoId: number
  equipo: string
  tipo: string | null
  reparto: string
  cedula: string
  persona: string | null
  motivo: string
}

// Lo que devuelve elegir el Excel (null si se cancela la ventana de elegir archivo)
export interface CargaPreparada {
  archivo: string
  vistaPrevia: VistaPreviaEscalafon
  // Las filas con error (hasta MAX_ERRORES_ESCALAFON) y cuantas hubo en total
  errores: ErrorEscalafon[]
  totalErrores: number
}

export const MAX_ERRORES_ESCALAFON = 500

export type AccionEscalafon = 'NUEVO' | 'ACTUALIZADO' | 'REACTIVADO' | 'NO VIGENTE' | 'ELIMINADO'

// Que le pasa (o le paso) a una persona con una carga
export interface CambioEscalafon {
  cedula: string
  nombres: string
  accion: AccionEscalafon
  detalle: string | null
}

// Una carga aplicada, para el historial
export interface CargaEscalafon {
  id: number
  archivo: string
  administrador: string
  aplicadaEn: string
  filasValidas: number
  filasConError: number
  nuevos: number
  actualizados: number
  reactivados: number
  noVigentes: number
  eliminados: number
}

// Aviso al administrador cuando ya toca actualizar el escalafon
export interface RecordatorioEscalafon {
  // Fecha de la ultima carga aplicada (ISO), o null si nunca se cargo
  ultima: string | null
  meses: number
  toca: boolean
}

// Firmas de la orden de trabajo. Supervisor y jefe: guardados en Firmas de la orden (059 y 060),
// se pueden cambiar sobre la hoja solo para esa impresion (2026-11-25 y 26). Vacios: queda la linea
// para firmar a mano.
// Firma del informe tecnico (080): quien lo firma, guardado una vez en Pies de firma
export interface FirmaInforme {
  nombre: string
  grado: string
  cargo: string
}

// Un informe tecnico emitido (046 y 083), para el Registro de informes
export interface InformeEmitido {
  id: number
  numero: string
  fecha: string
  asunto: string
  para: string | null
  firma: string | null
  equipos: string | null
  usuario: string | null
  pc: string
}

// Siglas guardadas del informe tecnico de un reparto (084), como FA-JI-H. null: sin siglas
export interface SiglasInforme {
  id: number
  reparto: string
  siglas: string | null
}

// Las siglas que salen solas en la hoja del informe: las del reparto de trabajo de quien lo hace
// (084). null si no tiene reparto o el reparto no tiene siglas: se escriben en la hoja.
export interface SiglasPropias {
  repartoId: number | null
  reparto: string | null
  siglas: string | null
}

// Tecnico habilitado que puede firmar el informe tecnico, con el grado y nombre del escalafon
export interface TecnicoFirma {
  id: number
  nombre: string
  grado: string
}

// Lo que se repite en cada informe tecnico (082): el codigo del numero y a quien va dirigido
export interface DatosFijosInforme {
  codigo: string
  paraNombre: string
  paraCargo: string
}

export interface FirmasOrden {
  // El nombre (solo letras en mayuscula) y la cedula (10 cifras) de cada uno (2026-11-25)
  supervisor: string
  supervisorCi: string
  jefe: string
  jefeCi: string
  // Del tecnico de cada ticket, si la base no los tiene: "tecnico-<id>" (nombre, si el ticket no
  // tiene tecnico) y "tecnicoCi-<id>" (su cedula). Van por ticket: cada uno puede tener otro tecnico.
  porTicket?: Record<string, string>
}
