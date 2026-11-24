import { manejar } from './ipcSeguro'
import { exigirSesion } from './sesion'

// Canales que solo puede usar quien entro a la app como tecnico o administrador: registrar,
// atender, solucionar, corregir y reabrir tickets, y las listas que usan esas pantallas. Antes de
// atender el pedido se exige la sesion (auditoria del 2026-11-20, hallazgo 1): la revision del
// remitente de ipcSeguro.ts comprueba de donde viene el pedido, no quien entro. Un usuario
// solicitante o una pantalla sin sesion reciben el aviso de exigirSesion y no se toca la base.
// Va aparte de ipcSeguro.ts porque sesion.ts ya usa manejar: juntos quedarian en un ciclo.
export function manejarConSesion(canal: string, funcion: Parameters<typeof manejar>[1]): void {
  manejar(canal, (evento, ...datos) => {
    exigirSesion()
    return funcion(evento, ...datos)
  })
}
