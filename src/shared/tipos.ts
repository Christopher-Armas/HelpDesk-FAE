// Tipos que comparten el proceso principal, el preload y la pantalla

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
}

// Grado o reparto, para elegirlos en Altas si cambiaron (migración 009)
export interface ItemEscalafon {
  id: number
  nombre: string
}

// Categoría del problema: Red, Soporte o Mantenimiento (migración 012)
export interface Categoria {
  id: number
  nombre: string
}

// Equipo que la persona deja en TICs al registrar el ticket (migración 010)
export interface DatosEquipo {
  // Quién deja el equipo: el solicitante u otra persona
  entregadoPor: string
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
  // Quién se llevó el equipo al solucionar (migración 013)
  equipoRetiradoPor: string | null
}

// Datos para solucionar: el técnico es obligatorio si el ticket todavía estaba PENDIENTE
export interface DatosSolucion {
  tecnicoId: number | null
  categoriaId: number
  falla: string
  solucion: string
  // Quién se lleva el equipo, si está en TICs (migración 013). null si no hay equipo.
  retiradoPor: string | null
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
