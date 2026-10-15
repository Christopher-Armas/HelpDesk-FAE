import { ElectronAPI } from '@electron-toolkit/preload'
import type { Categoria, Persona, TicketRegistrado } from '../shared/tipos'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      buscarPersona: (cedula: string) => Promise<Persona | null>
      listarCategorias: () => Promise<Categoria[]>
      registrarTicket: (
        cedula: string,
        telefono: string,
        categoriaId: number,
        descripcion: string
      ) => Promise<TicketRegistrado>
    }
  }
}
