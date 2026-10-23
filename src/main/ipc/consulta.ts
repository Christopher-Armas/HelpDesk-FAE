import { ipcMain } from 'electron'
import { ticketsDePersona } from '../datos/consulta'
import { validarCedula } from '../../shared/cedula'
import type { TicketConsulta } from '../../shared/tipos'

export function registrarIpcConsulta(): void {
  // Solo lectura: Consulta no cambia ningún ticket.
  // La cédula se vuelve a validar aquí: no se confía solo en la pantalla.
  ipcMain.handle('consulta:persona', (_e, cedula: unknown): Promise<TicketConsulta[]> => {
    const texto = String(cedula ?? '').trim()
    if (!validarCedula(texto)) throw new Error('La cédula no es válida.')
    return ticketsDePersona(texto)
  })
}
