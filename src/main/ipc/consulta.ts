import { ipcMain } from 'electron'
import { ticketPorNumero, ticketsDePersona } from '../datos/consulta'
import { validarCedula } from '../../shared/cedula'
import type { TicketConsulta } from '../../shared/tipos'

export function registrarIpcConsulta(): void {
  // Solo lectura: Consulta no cambia ningún ticket.
  // La cédula y el número se vuelven a validar aquí: no se confía solo en la pantalla.
  ipcMain.handle('consulta:persona', (_e, cedula: unknown): Promise<TicketConsulta[]> => {
    const texto = String(cedula ?? '').trim()
    if (!validarCedula(texto)) throw new Error('La cédula no es válida.')
    return ticketsDePersona(texto)
  })
  ipcMain.handle('consulta:numero', (_e, numero: unknown): Promise<TicketConsulta | null> => {
    const n = Number(numero)
    if (!Number.isInteger(n) || n <= 0) throw new Error('Escriba un N.º de ticket válido.')
    return ticketPorNumero(n)
  })
}
