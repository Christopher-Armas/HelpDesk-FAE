// Tipos que comparten el proceso principal, el preload y la pantalla

// Quién entró a la app (migración 017). Técnico: ve "Ingreso de tickets". Administrador: todo.
export interface Sesion {
  rol: 'tecnico' | 'admin'
  // Técnico: id en tecnicos. Administrador: id en administradores.
  id: number
  nombre: string
  // Solo administrador: su usuario, y si todavía usa la clave temporal (migración 018)
  usuario?: string
  claveTemporal?: boolean
}

// Pantalla "Usuarios y claves" (migración 032): lo que se ve de cada usuario. Nunca la clave.
export interface UsuarioAdministrador {
  id: number
  usuario: string
  nombre: string
  activo: boolean
  bloqueado: boolean
  claveTemporal: boolean
  ultimoIngreso: string | null
}

export interface UsuarioTecnico {
  id: number
  nombres: string
  activo: boolean
  tieneClave: boolean
  bloqueado: boolean
  ultimoIngreso: string | null
}

// Control de equipos (migraciones 033 y 035)
export interface Equipo {
  // Número del equipo en la base (035); el código del bien (sticker) puede faltar
  id: number
  codigo: string | null
  repartoId: number
  reparto: string
  responsableCedula: string | null
  // Grado y nombre del responsable según el escalafón; null si no tiene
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
  // Directoría y sección del equipo (036), por su nombre; null si no se reconocieron
  directoria: string | null
  seccion: string | null
  // Columnas del archivo que no se relacionaron con ningún dato (035): {"título": "valor"}
  otros: Record<string, string> | null
  estado: 'ACTIVO' | 'BAJA'
  actualizadoEn: string
  // Panel de equipos (041 y 042): usuario de Windows y correo de quien lo usa, el lugar si el
  // custodio es un lugar, si está en reparación, el custodio en palabras y la situación calculada
  usuario: string | null
  correo: string | null
  ubicacionId: number | null
  enReparacion: boolean
  custodio: string | null
  situacion: SituacionEquipo
  directoriaId: number | null
  seccionId: number | null
  // Código que genera el sistema para cada equipo, "TIC-00001" (043); conexión y Directorio Activo
  codigoTic: string
  conexion: 'CABLE' | 'WIFI' | 'SIN RED' | null
  directorioActivo: 'AGREGADO' | 'PENDIENTE' | null
}

// Panel de equipos (migración 041)
export type SituacionEquipo = 'ASIGNADO' | 'EN BODEGA' | 'EN REPARACIÓN' | 'SIN CUSTODIO' | 'BAJA'
export const SITUACIONES_EQUIPO: SituacionEquipo[] = [
  'ASIGNADO',
  'EN BODEGA',
  'EN REPARACIÓN',
  'SIN CUSTODIO',
  'BAJA'
]

export type TipoMovimiento =
  'INGRESO' | 'CAMBIO DE CUSTODIO' | 'A BODEGA' | 'A REPARACIÓN' | 'REPARADO' | 'BAJA'

// El custodio de un equipo: una persona del escalafón, una escrita a mano o un lugar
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

// Cuántos equipos hay en cada situación (las cifras de arriba del panel)
export type ResumenEquipos = Record<SituacionEquipo, number> & { total: number }

// Plantilla de equipos (paso 3): lo que se va a cargar, o los errores que hay que corregir antes
export interface VistaPreviaPlantilla {
  archivo: string
  // Equipos listos para cargar (0 si hay errores: no se carga ninguno)
  total: number
  porReparto: { reparto: string; equipos: number }[]
  // Las primeras filas, para ver que se leyeron bien
  muestra: {
    fila: number
    codigo: string
    serial: string
    nombre: string
    tipo: string
    reparto: string
    custodio: string
  }[]
  errores: { fila: number; motivo: string }[]
  totalErrores: number
}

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
  // CABLE, WIFI, SIN RED o vacío; AGREGADO, PENDIENTE o vacío (043)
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

export interface VistaPreviaInventario {
  carga: number
  filasValidas: number
  nuevos: number
  actualizados: number
  sinCambios: number
  sinResponsable: number
  // Filas con error, contando las que resultaron ser un equipo repetido (035)
  filasConError: number
  // Equipos sin número de serie (equipos viejos o clones que no lo tienen grabado)
  sinSerie: number
  // Equipos con la directoría reconocida, y personas sin directoría en el escalafón a las que se
  // les completa con la de su equipo (036)
  conDirectoria: number
  completanDirectoria: number
  // Equipos del reparto que ya estaban y no vienen en el archivo (no se tocan)
  noAparecen: number
}

export interface CambioInventario {
  // La fila del archivo y cómo se reconoce el equipo (código, serie, MAC o nombre)
  fila: number
  equipo: string
  accion: 'NUEVO' | 'ACTUALIZADO' | 'SIN CAMBIOS'
  detalle: string | null
  responsableCedula: string | null
  responsableTexto: string | null
}

export interface ErrorInventario {
  fila: number
  equipo: string
  motivo: string
}

// Un equipo que se registra desde Altas porque no está en el inventario (037). Todo opcional.
export interface DatosEquipoNuevo {
  codigo: string
  serial: string
  // Nombre del equipo en la red (el que trae OCS): así se reconoce en la próxima carga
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
}

// El archivo del inventario recién leído, para relacionar sus columnas (035). El archivo queda en
// el proceso principal hasta que se prepara la carga.
export interface ArchivoInventario {
  archivo: string
  // Los títulos de las columnas; las que no tienen título se llaman "Columna N"
  titulos: string[]
  // Hasta 3 valores de ejemplo de cada columna
  ejemplos: string[][]
  filas: number
  // A qué columna va cada dato: el del formato guardado que encaja, o el que se sugiere por títulos
  mapeo: Partial<Record<string, number>>
  // El nombre del formato guardado que se usó, o null si se sugirió por los títulos
  formato: string | null
}

export interface CargaInventarioPreparada {
  archivo: string
  // El formato que se guardó con esta carga, o null
  formatoGuardado: string | null
  reparto: string
  vistaPrevia: VistaPreviaInventario
  cambios: CambioInventario[]
  // Las filas con error (hasta MAX_ERRORES_ESCALAFON) y cuántas hubo en total
  errores: ErrorInventario[]
  totalErrores: number
}

// Datos del escalafón que se muestran en el ticket
export interface Persona {
  cedula: string
  nombres: string
  gradoId: number
  grado: string
  repartoId: number
  reparto: string
  // null si el escalafón no lo tiene o es inválido: el registro lo pide
  telefono: string | null
  // Directoría y sección (migración 015); null si todavía no se le asignaron
  directoriaId: number | null
  directoria: string | null
  seccionId: number | null
  seccion: string | null
  // Subsección (migración 020); null si no tiene
  subseccionId: number | null
  subseccion: string | null
  // false si ya no consta en el escalafón (migración 021): no puede generar tickets, pero sus
  // tickets viejos se siguen consultando
  vigente: boolean
}

// Resultado de "Buscar por nombre" (para quien no sabe la cédula)
export interface PersonaEncontrada {
  cedula: string
  nombres: string
  grado: string
  reparto: string
  vigente: boolean
}

// Cuántas personas muestra como máximo "Buscar por nombre"
export const MAX_ENCONTRADOS = 20

// Grado o reparto, para elegirlos en Altas si cambiaron (migración 009)
export interface ItemEscalafon {
  id: number
  nombre: string
}

// Sección de una directoría (migración 015)
export interface Seccion extends ItemEscalafon {
  directoriaId: number
}

// Subsección de una sección (migración 020)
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

// Categoría del problema: Red, Soporte o Mantenimiento (migración 012)
export interface Categoria {
  id: number
  nombre: string
}

// Equipo que la persona deja en TICs al registrar el ticket (migración 010)
export interface DatosEquipo {
  // Quién deja el equipo: el solicitante u otra persona ("GRADO NOMBRES" si consta en el
  // escalafón), con su cédula (migración 025)
  entregadoPor: string
  entregadoCedula: string
  modelo: string
}

// Lo que devuelve la base al guardar un ticket
export interface TicketRegistrado {
  id: number
  numero: number
  anio: number
  creadoEn: string
}

// Número apartado al presionar "Generar ticket" (003 y 034): id interno y el N.º del año
export interface NumeroReservado {
  id: number
  numero: number
  anio: number
}

// Estados del ticket (tabla estados, migración 001)
export const ESTADOS = {
  PENDIENTE: 1,
  EN_PROCESO: 2,
  EN_ESPERA: 3,
  ARCHIVADO: 4,
  SOLUCIONADO: 5,
  ANULADO: 6,
  // Final: archivado que cumplió los 30 días y los 3 meses sin solución (migración 029)
  NO_SOLUCIONADO: 7
} as const

// Listas de Consulta de incidencias (029): EN ESPERA (sus 30 días), ARCHIVADO (sus 3 meses) y los
// ya cerrados como NO SOLUCIONADO
export type EtapaSinSolucion = 'espera' | 'archivados' | 'cerrados'

// Los plazos configurados en la base (migraciones 001 y 029)
export interface Plazos {
  diasEspera: number
  diasRepuesto: number
  mesesArchivado: number
  // Para atender un PENDIENTE o EN PROCESO sin equipo en TICs (solo avisa que está atrasado)
  diasAtencion: number
}

export interface TicketsDeEtapa extends Plazos {
  tickets: TicketConsulta[]
}

// "Llegó el repuesto" con el equipo ya devuelto (029): quién lo trae de nuevo y el modelo
export interface DatosRetomar {
  entregadoPor: string
  entregadoCedula: string | null
  modelo: string
}

export interface Tecnico {
  id: number
  nombres: string
}

// Ticket como lo ve el técnico en Atención técnica
export interface TicketAtencion {
  // id interno (no se reinicia); el que se muestra es numero/anio
  id: number
  // N.º del ticket dentro de su año (migración 034): se muestra "001/2027"
  numero: number
  anio: number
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
  // Quién dejó el equipo y el modelo (Altas, migración 010)
  equipoEntregadoPor: string | null
  equipoModelo: string | null
  // Código del sticker del equipo (migración 022); null si no se anotó
  equipoCodigo: string | null
  // Cédula de quien dejó el equipo (migración 025); null en los tickets anteriores
  equipoEntregadoCedula: string | null
  // Cuándo se devolvió el equipo sin solución (008); desde la 029 también EN ESPERA
  equipoDevueltoEn: string | null
  // Trabajo realizado: el que se va anotando en Modificación mientras está abierto (Rosa,
  // 2026-11-11); al solucionar en Atención, el campo empieza con él
  solucion: string | null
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
  solicitante: string
  descripcion: string
  // Cuándo se archivó (se cumplió el plazo)
  fecha: string
}

// Ticket como se ve en Consulta (solo lectura): todo lo que tiene la orden de trabajo
export interface TicketConsulta extends TicketAtencion {
  // El id de la categoría, para corregirla en Modificación (038); null si todavía no tiene
  categoriaId: number | null
  categoria: string | null
  fallaEncontrada: string | null
  solucion: string | null
  motivoAnulacion: string | null
  equipoModelo: string | null
  equipoEntregadoPor: string | null
  equipoDevueltoEn: string | null
  motivoDevolucion: string | null
  // Quién se llevó el equipo al solucionar (migración 013) o al devolverlo, y su cédula (025)
  equipoRetiradoPor: string | null
  equipoRetiradoCedula: string | null
  // Cuándo pasó a SOLUCIONADO, del historial (el último, si se reabrió); null si no se solucionó.
  // Lo usa el informe del mes y del trimestre para el tiempo promedio
  solucionadoEn: string | null
  // Cuándo se empezó a atender: la primera vez que dejó PENDIENTE sin anularse (a EN PROCESO, EN
  // ESPERA o directo a SOLUCIONADO), del historial; null si nunca se atendió. Para el informe
  // del mes y del trimestre (pedido de Christopher, 2026-11-12)
  atendidoEn: string | null
  // Para la hoja de trabajo impresa (OrdenTrabajo.docx): dónde trabaja la persona (015) y la cédula
  // del técnico. "Correo:" sale en blanco: el correo se quitó en la migración 030
  directoria: string | null
  seccion: string | null
  tecnicoCedula: string | null
}

// Lo que se guarda junto de un ticket abierto en Modificación (Rosa, 2026-11-11), con un solo
// "Guardar cambios". null en cada parte: esa parte no cambia.
export interface CambiosAbierto {
  categoriaId: number | null
  // El trabajo realizado anotado; '' lo borra
  trabajo: string | null
  // Si dejó el equipo en TICs (solo PENDIENTE o EN PROCESO): quién lo deja y el modelo, o
  // { dejo: false } si no lo dejó
  equipo: { dejo: true; datos: DatosEquipo } | { dejo: false } | null
}

// Datos para reactivar un ARCHIVADO o un SOLUCIONADO desde Modificación (migración 014)
export interface DatosReactivar {
  motivo: string
  // Solo si el ticket no tiene técnico; si no, null
  tecnicoId: number | null
  // Solo si el equipo ya salió de TICs y la persona lo trae de nuevo; si no, null
  entregadoPor: string | null
  entregadoCedula: string | null
  modelo: string | null
}

// Datos para solucionar: el técnico es obligatorio si el ticket todavía estaba PENDIENTE
export interface DatosSolucion {
  tecnicoId: number | null
  categoriaId: number
  falla: string
  solucion: string
  // Quién se lleva el equipo, si está en TICs (migración 013), y su cédula (025). null si no hay
  // equipo.
  retiradoPor: string | null
  retiradoCedula: string | null
}

// "Equipo devuelto" de un archivado: el motivo y quién se lleva el equipo con su cédula (025)
export interface DatosDevolucion {
  motivo: string
  retiradoPor: string
  retiradoCedula: string
}

// Reportes: los tickets que se ven en la tabla y una línea con los filtros usados, para el archivo
export interface DatosReporte {
  filtros: string
  tickets: TicketConsulta[]
}

// Informe del mes o del trimestre para el PDF (2026-11-03): la pantalla ya hizo las cuentas y
// manda los textos tal como se ven
export interface DatosInforme {
  titulo: string
  periodo: string
  // ayuda: qué cuenta la cifra, en una línea (Rosa, 2026-11-12)
  cifras: { titulo: string; valor: string; ayuda?: string }[]
  tablas: { titulo: string; columnas: string[]; filas: string[][] }[]
}

// Logos del encabezado de la orden de trabajo, como direcciones data: ('' si no hay)
export interface LogosOrden {
  logo: string
  marcaAgua: string
}

// Cuántas órdenes de trabajo se imprimen a la vez como máximo (un PDF de una hoja por ticket)
export const MAX_ORDENES = 1000

// Actualizar escalafón (migración 021)
// Resumen de una carga antes de aplicarla (y lo que se hizo al aplicarla)
export interface VistaPreviaEscalafon {
  carga: number
  filasValidas: number
  vigentesActuales: number
  // El Excel trae menos del 80 % del personal vigente: hay que confirmar que está completo
  pocos: boolean
  nuevos: number
  actualizados: number
  reactivados: number
  sinCambios: number
  noVigentes: number
  eliminados: number
  gradosNuevos: string[]
  repartosNuevos: string[]
}

// Una fila del Excel que no se carga, con su número de fila y el motivo
export interface ErrorEscalafon {
  fila: number
  cedula: string
  motivo: string
}

// Lo que devuelve elegir el Excel (null si se cancela la ventana de elegir archivo)
export interface CargaPreparada {
  archivo: string
  vistaPrevia: VistaPreviaEscalafon
  // Las filas con error (hasta MAX_ERRORES_ESCALAFON) y cuántas hubo en total
  errores: ErrorEscalafon[]
  totalErrores: number
}

export const MAX_ERRORES_ESCALAFON = 500

export type AccionEscalafon = 'NUEVO' | 'ACTUALIZADO' | 'REACTIVADO' | 'NO VIGENTE' | 'ELIMINADO'

// Qué le pasa (o le pasó) a una persona con una carga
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

// Aviso al administrador cuando ya toca actualizar el escalafón
export interface RecordatorioEscalafon {
  // Fecha de la última carga aplicada (ISO), o null si nunca se cargó
  ultima: string | null
  meses: number
  toca: boolean
}
