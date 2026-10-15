import { ElectronAPI } from '@electron-toolkit/preload'
import type { Persona } from '../shared/tipos'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      buscarPersona: (cedula: string) => Promise<Persona | null>
    }
  }
}
