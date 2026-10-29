import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Empty, Popover, Tag, Typography } from 'antd'
import { BellFilled, BellOutlined } from '@ant-design/icons'
import type { AvisoCampana, RecordatorioEscalafon } from '../../../shared/tipos'
import { fechaHora, numeroTicket, soloFecha } from '../utils/formato'

// Cada cuánto se revisan los avisos, además de con cada cambio en los tickets
const RECARGAR_MS = 2 * 60 * 1000

interface Props {
  // Abre el ticket en Atención de incidencias
  alAbrir: (ticketId: number) => void
  // Solo para el administrador: pasaron los meses sin actualizar el escalafón (null si no toca)
  escalafon?: RecordatorioEscalafon | null
  // Va a "Actualizar escalafón"
  alAbrirEscalafon?: () => void
}

// Campana del HelpDesk. Avisa los equipos que hay que devolver (se cumplió el plazo) y, al
// administrador, cuando pasaron los meses sin actualizar el escalafón. Es solo un recordatorio:
// el escalafón nuevo puede salir antes o después.
// Cada aviso se quita solo (al marcar "Equipo devuelto" o al actualizar el escalafón): no hay que
// marcar nada como leído.
// Sin avisos: campana gris. Con avisos: campana amarilla y el número en rojo.
function CampanaAvisos({ alAbrir, escalafon, alAbrirEscalafon }: Props): React.JSX.Element {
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

  const cantidad = avisos.length + (escalafon ? 1 : 0)
  const hayAvisos = cantidad > 0

  const lista = (
    <div style={{ width: 380, maxHeight: 420, overflowY: 'auto' }}>
      {!hayAvisos ? (
        <Empty description="No hay avisos" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <>
          {escalafon && (
            <div
              onClick={() => {
                setAbierta(false)
                alAbrirEscalafon?.()
              }}
              style={{ padding: '8px 4px', borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}
            >
              <div>
                <Tag color="blue">Escalafón</Tag>
                <b>Revisar si hay un escalafón nuevo</b>
              </div>
              <Typography.Text style={{ display: 'block', width: 360 }}>
                {escalafon.ultima
                  ? `La última actualización fue el ${soloFecha(escalafon.ultima)}, hace más de ${escalafon.meses} meses.`
                  : 'Todavía no se ha cargado ningún escalafón.'}
              </Typography.Text>
            </div>
          )}
          {avisos.map((a) => (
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
          ))}
        </>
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
      <Badge count={cantidad} offset={[-4, 4]}>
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
