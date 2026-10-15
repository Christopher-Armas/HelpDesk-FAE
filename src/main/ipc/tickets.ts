import { ipcMain } from 'electron'
import { hostname } from 'os'
import { revisarCedula } from '../../shared/cedula'
import { telefonoValido } from '../../shared/telefono'
import { guardarTicket, listarCategorias } from '../datos/tickets'
import type { Categoria, TicketRegistrado } from '../../shared/tipos'

export function registrarIpcTickets(): void {
  ipcMain.handle('categorias:listar', (): Promise<Categoria[]> => listarCategorias())

  // Los datos se vuelven a validar aquí: no se confía solo en la pantalla
  ipcMain.handle(
    'tickets:registrar',
    async (
      _evento,
      cedula: unknown,
      telefono: unknown,
      categoriaId: unknown,
      descripcion: unknown
    ): Promise<TicketRegistrado> => {
      const textoCedula = String(cedula ?? '').trim()
      const textoTelefono = String(telefono ?? '').trim()
      const categoria = Number(categoriaId)
      const texto = String(descripcion ?? '').trim()

      const resultado = revisarCedula(textoCedula)
      if (!resultado.valida) throw new Error(resultado.motivo)
      if (!telefonoValido(textoTelefono)) throw new Error('El teléfono no es válido.')
      if (!Number.isInteger(categoria) || categoria <= 0) throw new Error('Elija una categoría.')
      if (!texto) throw new Error('La descripción no puede estar vacía.')

      return guardarTicket(textoCedula, textoTelefono, categoria, texto, hostname())
    }
  )
}
