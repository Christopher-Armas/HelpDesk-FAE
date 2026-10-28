import { ipcMain } from 'electron'
import { hostname } from 'os'
import { anular } from '../datos/atencion'
import { ticketsAnulados } from '../datos/consulta'
import type { TicketConsulta } from '../../shared/tipos'

export function registrarIpcBajas(): void {
  ipcMain.handle('bajas:listar', (): Promise<TicketConsulta[]> => ticketsAnulados())
  // Los datos se vuelven a validar aquí: no se confía solo en la pantalla
  ipcMain.handle('bajas:anular', (_e, id: unknown, motivo: unknown): Promise<void> => {
    const n = Number(id)
    if (!Number.isInteger(n) || n <= 0) throw new Error('Falta el ticket.')
    const texto = String(motivo ?? '').trim()
    if (!texto) throw new Error('Escriba el motivo de la baja.')
    return anular(hostname(), n, texto)
  })
}
