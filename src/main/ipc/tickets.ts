import { ipcMain } from 'electron'
import { hostname } from 'os'
import { revisarCedula } from '../../shared/cedula'
import { telefonoValido } from '../../shared/telefono'
import { guardarTicket, listarCategorias, reservarNumero } from '../datos/tickets'
import type { Categoria, TicketRegistrado } from '../../shared/tipos'

export function registrarIpcTickets(): void {
  ipcMain.handle('categorias:listar', (): Promise<Categoria[]> => listarCategorias())

  // "Generar ticket": aparta el número para mostrarlo desde el principio
  ipcMain.handle('tickets:reservar', (): Promise<number> => reservarNumero(hostname()))

  // Los datos se vuelven a validar aquí: no se confía solo en la pantalla
  ipcMain.handle(
    'tickets:registrar',
    async (
      _evento,
      numero: unknown,
      cedula: unknown,
      telefono: unknown,
      descripcion: unknown,
      equipoEnTics: unknown
    ): Promise<TicketRegistrado> => {
      const numeroTicket = Number(numero)
      const textoCedula = String(cedula ?? '').trim()
      const textoTelefono = String(telefono ?? '').trim()
      const texto = String(descripcion ?? '').trim()

      if (!Number.isInteger(numeroTicket) || numeroTicket <= 0) {
        throw new Error('Falta el número del ticket: presione "Generar ticket".')
      }
      const resultado = revisarCedula(textoCedula)
      if (!resultado.valida) throw new Error(resultado.motivo)
      if (!telefonoValido(textoTelefono)) throw new Error('El teléfono no es válido.')
      if (!texto) throw new Error('La descripción no puede estar vacía.')

      return guardarTicket(
        numeroTicket,
        textoCedula,
        textoTelefono,
        texto,
        hostname(),
        equipoEnTics === true
      )
    }
  )
}
