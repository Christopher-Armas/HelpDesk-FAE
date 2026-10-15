import { ipcMain } from 'electron'
import { revisarCedula } from '../../shared/cedula'
import { buscarPersonaPorCedula } from '../datos/personal'
import type { Persona } from '../../shared/tipos'

export function registrarIpcPersonal(): void {
  // La cédula se vuelve a validar aquí: no se confía solo en la pantalla
  ipcMain.handle('personal:buscar', async (_evento, cedula: unknown): Promise<Persona | null> => {
    const texto = String(cedula ?? '').trim()
    const resultado = revisarCedula(texto)
    if (!resultado.valida) throw new Error(resultado.motivo)
    return buscarPersonaPorCedula(texto)
  })
}
