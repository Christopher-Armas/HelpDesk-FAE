import { hostname } from 'os'
import { anular } from '../datos/atencion'
import { ticketsAnulados } from '../datos/consulta'
import type { TicketConsulta } from '../../shared/tipos'
import { manejar } from '../ipcSeguro'
import { manejarConSesion } from '../ipcSesion'
import { exigirAdministrador } from '../sesion'

export function registrarIpcBajas(): void {
  manejarConSesion('bajas:listar', (): Promise<TicketConsulta[]> => ticketsAnulados())
  // Los datos se vuelven a validar aqui: no se confia solo en la pantalla
  manejar('bajas:anular', (_e, id: unknown, motivo: unknown): Promise<void> => {
    // Dar de baja es irreversible: solo el administrador (auditoria 2026-11-02, C3)
    exigirAdministrador()
    const n = Number(id)
    if (!Number.isInteger(n) || n <= 0) throw new Error('Falta el ticket.')
    const texto = String(motivo ?? '').trim()
    if (!texto) throw new Error('Escriba el motivo de la baja.')
    return anular(hostname(), n, texto)
  })
}
