import { ElectronAPI } from '@electron-toolkit/preload'
import type { Persona, TicketRegistrado } from '../shared/tipos'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      buscarPersona: (cedula: string) => Promise<Persona | null>
      registrarTicket: (
        cedula: string,
        telefono: string,
        descripcion: string
      ) => Promise<TicketRegistrado>
    }
  }
}
