import { ElectronAPI } from '@electron-toolkit/preload'
import type { Categoria, Persona, TicketRegistrado } from '../shared/tipos'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      buscarPersona: (cedula: string) => Promise<Persona | null>
      listarCategorias: () => Promise<Categoria[]>
      reservarNumeroTicket: () => Promise<number>
      registrarTicket: (
        numero: number,
        cedula: string,
        telefono: string,
        descripcion: string
      ) => Promise<TicketRegistrado>
    }
  }
}
