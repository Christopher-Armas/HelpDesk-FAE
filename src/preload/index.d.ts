import { ElectronAPI } from '@electron-toolkit/preload'

// Datos del solicitante que se muestran bloqueados en el registro
export interface Persona {
  cedula: string
  nombres: string
  grado: string
  reparto: string
  // null si el escalafón no lo tiene (o es inválido): el registro lo pide
  telefono: string | null
}

export interface TicketRegistrado {
  id: number
  creadoEn: string
}

// Funciones que las pantallas pueden llamar (ver src/main/ipc/)
export interface Api {
  buscarPersona: (cedula: string) => Promise<Persona | null>
  registrarTicket: (
    cedula: string,
    telefono: string,
    descripcion: string
  ) => Promise<TicketRegistrado>
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: Api
  }
}
