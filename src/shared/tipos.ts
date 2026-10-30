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

// Qué se corrige en "Directorías y secciones" (migraciones 019 y 020)
export type NivelCatalogo = 'directoria' | 'seccion' | 'subseccion'

// Directoría con sus secciones y cuántas personas tiene cada una (corrección, migración 019)
export interface DirectoriaConSecciones {
  id: number
  nombre: string
  personas: number
  secciones: {
    id: number
    nombre: string
    personas: number
    subsecciones: { id: number; nombre: string; personas: number }[]
  }[]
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
  creadoEn: string
}

// Estados del ticket (tabla estados, migración 001)
export const ESTADOS = {
  PENDIENTE: 1,
  EN_PROCESO: 2,
  EN_ESPERA: 3,
  ARCHIVADO: 4,
  SOLUCIONADO: 5,
  ANULADO: 6
} as const

export interface Tecnico {
  id: number
  nombres: string
}

// Ticket como lo ve el técnico en Atención de incidencias
export interface TicketAtencion {
  id: number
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
}

// Lo que necesita la bandeja: los tickets abiertos y los días de espera configurados
export interface BandejaAtencion {
  tickets: TicketAtencion[]
  diasEspera: number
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
  solicitante: string
  descripcion: string
  // Cuándo se archivó (se cumplió el plazo)
  fecha: string
}

// Ticket como se ve en Consulta (solo lectura): todo lo que tiene la orden de trabajo
export interface TicketConsulta extends TicketAtencion {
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

// Logos del encabezado de la orden de trabajo, como direcciones data: ('' si no hay)
export interface LogosOrden {
  escudo: string
  fae: string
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
