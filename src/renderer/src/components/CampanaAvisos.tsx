import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Empty, Popover, Tag, Typography } from 'antd'
import { BellFilled, BellOutlined } from '@ant-design/icons'
import type { AvisoCampana } from '../../../shared/tipos'
import { fechaHora, numeroTicket } from '../utils/formato'

// Cada cuánto se revisan los avisos, además de con cada cambio en los tickets
const RECARGAR_MS = 2 * 60 * 1000

interface Props {
  // Abre el ticket en Atención de incidencias
  alAbrir: (ticketId: number) => void
}

// Campana del HelpDesk. Por ahora avisa solo los equipos que hay que devolver (se cumplió el plazo).
// Cada aviso se quita solo al marcar "Equipo devuelto": no hay que marcar nada como leído.
// Sin avisos: campana gris. Con avisos: campana amarilla y el número en rojo.
function CampanaAvisos({ alAbrir }: Props): React.JSX.Element {
  const [avisos, setAvisos] = useState<AvisoCampana[]>([])
  const [abierta, setAbierta] = useState(false)

  const cargar = useCallback(async (): Promise<void> => {
    try {
      setAvisos(await window.api.listarAvisos())
    } catch {
      // Sin conexión: la campana queda con lo último que tenía
    }
  }, [])

  useEffect(() => {
    // La primera carga va en una promesa: React no quiere cambios de estado directos en el efecto
    Promise.resolve().then(cargar)
    const intervalo = setInterval(cargar, RECARGAR_MS)
    const dejarDeEscuchar = window.api.alCambiarTickets(() => {
      cargar()
    })
    return () => {
      clearInterval(intervalo)
      dejarDeEscuchar()
    }
  }, [cargar])

  const hayAvisos = avisos.length > 0

  const lista = (
    <div style={{ width: 380, maxHeight: 420, overflowY: 'auto' }}>
      {!hayAvisos ? (
        <Empty description="No hay equipos por devolver" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        avisos.map((a) => (
          <div
            key={a.ticketId}
            onClick={() => {
              setAbierta(false)
              alAbrir(a.ticketId)
            }}
            style={{ padding: '8px 4px', borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}
          >
            <div>
              <Tag color="red">Devolver equipo</Tag>
              <b>Ticket N.º {numeroTicket(a.ticketId)}</b>
            </div>
            <Typography.Text ellipsis style={{ display: 'block', width: 360 }}>
              Se cumplió el plazo. Hay que devolver el equipo a {a.solicitante}.
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {fechaHora(a.fecha)}
            </Typography.Text>
          </div>
        ))
      )}
    </div>
  )

  return (
    <Popover
      title="Avisos"
      content={lista}
      trigger="click"
      placement="bottomRight"
      open={abierta}
      onOpenChange={setAbierta}
    >
      <Badge count={avisos.length} offset={[-4, 4]}>
        <Button
          type="text"
          shape="circle"
          size="large"
          icon={
            hayAvisos ? (
              <BellFilled style={{ fontSize: 22, color: '#faad14' }} />
            ) : (
              <BellOutlined style={{ fontSize: 22, color: '#8c8c8c' }} />
            )
          }
        />
      </Badge>
    </Popover>
  )
}

export default CampanaAvisos
