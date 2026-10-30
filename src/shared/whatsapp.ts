// Avisar por WhatsApp a la persona del ticket (pedido del ingeniero, 2026-10-30).
// El botón abre WhatsApp con el número y el mensaje ya escritos: el técnico solo pulsa enviar.
// Se comparte entre el proceso principal (arma la dirección) y la pantalla (elige el mensaje).
import { ESTADOS } from './tipos'

// Solo los celulares tienen WhatsApp: 09 + 8 dígitos pasa a 593 9 + 8 dígitos (sin el 0).
// Un teléfono fijo o inválido devuelve null.
export function numeroWhatsApp(telefono: string | null): string | null {
  const t = (telefono ?? '').trim()
  return /^09\d{8}$/.test(t) ? `593${t.slice(1)}` : null
}

export const direccionWhatsApp = (numero: string, texto: string): string =>
  `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`

// Lo que hace falta del ticket para armar los mensajes
export interface TicketWhatsApp {
  id: number
  estadoId: number
  solicitante: string
  motivoEspera: string | null
  equipoRecibidoEn: string | null
  equipoDevueltoEn?: string | null
}

export interface MensajeWhatsApp {
  clave: string
  titulo: string
  texto: string
}

const FIRMA = 'Mesa de ayuda TICs - FAE'

// Mensajes que tienen sentido según el estado del ticket, el más útil primero
export function mensajesWhatsApp(t: TicketWhatsApp): MensajeWhatsApp[] {
  const n = String(t.id).padStart(3, '0')
  const saludo = `Buen día, ${t.solicitante}.`
  const equipoEnTics = Boolean(t.equipoRecibidoEn) && !t.equipoDevueltoEn
  const abierto = ([ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA] as number[]).includes(
    t.estadoId
  )
  const lista: MensajeWhatsApp[] = []

  if (equipoEnTics && (abierto || t.estadoId === ESTADOS.SOLUCIONADO)) {
    lista.push({
      clave: 'listo',
      titulo: 'Equipo listo para retirar',
      texto: `${saludo} Su equipo del ticket N.º ${n} ya está listo. Puede acercarse a retirarlo en TICs. ${FIRMA}`
    })
  }
  if (t.estadoId === ESTADOS.ARCHIVADO && equipoEnTics) {
    lista.push({
      clave: 'retirar',
      titulo: 'Retirar el equipo (plazo cumplido)',
      texto: `${saludo} Se cumplió el plazo de su ticket N.º ${n} y su equipo sigue en TICs. Por favor acérquese a retirarlo. ${FIRMA}`
    })
  }
  if (t.estadoId === ESTADOS.PENDIENTE || t.estadoId === ESTADOS.EN_PROCESO) {
    lista.push({
      clave: 'recibido',
      titulo: 'Ticket recibido y en atención',
      texto: `${saludo} Recibimos su requerimiento (ticket N.º ${n}) y lo estamos atendiendo. Le avisaremos cuando esté listo. ${FIRMA}`
    })
  }
  if (t.estadoId === ESTADOS.EN_ESPERA) {
    const motivo = t.motivoEspera ? `: ${t.motivoEspera}` : ''
    lista.push({
      clave: 'espera',
      titulo: 'Ticket en espera',
      texto: `${saludo} Su ticket N.º ${n} está en espera${motivo}. Le avisaremos apenas podamos continuar. ${FIRMA}`
    })
  }
  if (t.estadoId === ESTADOS.SOLUCIONADO && !equipoEnTics) {
    lista.push({
      clave: 'solucionado',
      titulo: 'Ticket solucionado',
      texto: `${saludo} Su ticket N.º ${n} quedó solucionado. Si el problema vuelve, comuníquese con TICs. ${FIRMA}`
    })
  }
  // Siempre se puede pedir que se comunique, en cualquier estado
  lista.push({
    clave: 'contacto',
    titulo: 'Pedir que se comunique con TICs',
    texto: `${saludo} Le escribimos de TICs por su ticket N.º ${n}. Por favor comuníquese con nosotros. ${FIRMA}`
  })
  return lista
}
