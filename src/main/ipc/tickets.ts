import { ipcMain } from 'electron'
import { revisarCedula } from '../../shared/cedula'
import { telefonoValido } from '../../shared/telefono'
import { guardarTicket } from '../datos/tickets'
import type { TicketRegistrado } from '../../shared/tipos'

export function registrarIpcTickets(): void {
  // Los datos se vuelven a validar aquí: no se confía solo en la pantalla
  ipcMain.handle(
    'tickets:registrar',
    async (
      _evento,
      cedula: unknown,
      telefono: unknown,
      descripcion: unknown
    ): Promise<TicketRegistrado> => {
      const textoCedula = String(cedula ?? '').trim()
      const textoTelefono = String(telefono ?? '').trim()
      const texto = String(descripcion ?? '').trim()

      const resultado = revisarCedula(textoCedula)
      if (!resultado.valida) throw new Error(resultado.motivo)
      if (!telefonoValido(textoTelefono)) throw new Error('El teléfono no es válido.')
      if (!texto) throw new Error('La descripción no puede estar vacía.')

      return guardarTicket(textoCedula, textoTelefono, texto)
    }
  )
}
