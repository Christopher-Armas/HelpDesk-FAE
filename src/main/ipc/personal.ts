import { ipcMain } from 'electron'
import { hostname } from 'os'
import { revisarCedula } from '../../shared/cedula'
import { telefonoValido } from '../../shared/telefono'
import {
  actualizarPersona,
  buscarPersonaPorCedula,
  listarGrados,
  listarRepartos
} from '../datos/personal'
import type { ItemEscalafon, Persona } from '../../shared/tipos'

export function registrarIpcPersonal(): void {
  // La cédula se vuelve a validar aquí: no se confía solo en la pantalla
  ipcMain.handle('personal:buscar', async (_evento, cedula: unknown): Promise<Persona | null> => {
    const texto = String(cedula ?? '').trim()
    const resultado = revisarCedula(texto)
    if (!resultado.valida) throw new Error(resultado.motivo)
    return buscarPersonaPorCedula(texto)
  })
  ipcMain.handle('grados:listar', (): Promise<ItemEscalafon[]> => listarGrados())
  ipcMain.handle('repartos:listar', (): Promise<ItemEscalafon[]> => listarRepartos())

  ipcMain.handle(
    'personal:actualizar',
    async (
      _evento,
      cedula: unknown,
      gradoId: unknown,
      repartoId: unknown,
      telefono: unknown
    ): Promise<number> => {
      const textoCedula = String(cedula ?? '').trim()
      const textoTelefono = String(telefono ?? '').trim()
      const grado = Number(gradoId)
      const reparto = Number(repartoId)

      const resultado = revisarCedula(textoCedula)
      if (!resultado.valida) throw new Error(resultado.motivo)
      if (!Number.isInteger(grado) || grado <= 0) throw new Error('Falta el grado.')
      if (!Number.isInteger(reparto) || reparto <= 0) throw new Error('Falta el reparto.')
      if (!telefonoValido(textoTelefono)) throw new Error('El teléfono no es válido.')

      return actualizarPersona(textoCedula, grado, reparto, textoTelefono, hostname())
    }
  )
}
