import type { TicketAtencion } from '../../../shared/tipos'
import { situacionEquipo } from '../utils/formato'

// Línea pequeña debajo del estado en las listas: dónde está el equipo (situacionEquipo).
// "extra" se agrega al final, por ejemplo los días del equipo en TICs de un ticket EN ESPERA.
function LineaEquipo({
  ticket,
  diasEspera = 7,
  extra
}: {
  ticket: TicketAtencion
  diasEspera?: number
  extra?: string
}): React.JSX.Element {
  const equipo = situacionEquipo(ticket, diasEspera)
  return (
    <div
      style={{
        fontSize: 12,
        marginTop: 4,
        color: equipo.letra,
        fontWeight: equipo.urgente ? 600 : 400
      }}
    >
      {equipo.texto}
      {extra && ` · ${extra}`}
    </div>
  )
}

export default LineaEquipo
