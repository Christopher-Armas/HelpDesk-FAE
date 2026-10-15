// Tipos que comparten el proceso principal, el preload y la pantalla

// Datos del escalafón que se muestran en el ticket
export interface Persona {
  cedula: string
  nombres: string
  grado: string
  reparto: string
  // null si el escalafón no lo tiene o es inválido: el registro lo pide
  telefono: string | null
}

// Lo que devuelve la base al guardar un ticket
export interface TicketRegistrado {
  id: number
  creadoEn: string
}
