import {
  equiposDevueltos,
  ticketPorNumero,
  ticketsDeEtapa,
  ticketsDePersona,
  ticketsRecientes
} from '../datos/consulta'
import { validarCedula } from '../../shared/cedula'
import type { TicketConsulta, TicketsDeEtapa } from '../../shared/tipos'
import { manejar } from '../ipcSeguro'
import { manejarConSesion } from '../ipcSesion'
import { exigirSesion } from '../sesion'

export function registrarIpcConsulta(): void {
  // Solo lectura: Consulta no cambia ningun ticket.
  // La cedula y el numero se vuelven a validar aqui: no se confia solo en la pantalla.
  // Los 10 ultimos tickets, para abrir uno sin escribir la cedula (tecnicos y administrador)
  manejar('consulta:recientes', (): Promise<TicketConsulta[]> => {
    exigirSesion()
    return ticketsRecientes(10)
  })
  manejarConSesion('consulta:persona', (_e, cedula: unknown): Promise<TicketConsulta[]> => {
    const texto = String(cedula ?? '').trim()
    if (!validarCedula(texto)) throw new Error('La cédula no es válida.')
    return ticketsDePersona(texto)
  })
  manejarConSesion(
    'consulta:numero',
    (_e, numero: unknown, anio: unknown): Promise<TicketConsulta | null> => {
      const n = Number(numero)
      const a = Number(anio)
      if (!Number.isInteger(n) || n <= 0) throw new Error('Escriba un N.º de ticket válido.')
      if (!Number.isInteger(a) || a < 2000 || a > 2999) throw new Error('Elija el año del ticket.')
      return ticketPorNumero(n, a)
    }
  )
  // Equipos ya devueltos (archivados con el equipo entregado), para "Equipos por devolver"
  manejarConSesion('consulta:devueltos', (): Promise<TicketConsulta[]> => equiposDevueltos())
  // Etapas de un archivado sin solucion (029)
  manejarConSesion('consulta:etapa', (_e, etapa: unknown): Promise<TicketsDeEtapa> => {
    if (etapa !== 'espera' && etapa !== 'archivados' && etapa !== 'cerrados') {
      throw new Error('Etapa no válida.')
    }
    return ticketsDeEtapa(etapa)
  })
}
