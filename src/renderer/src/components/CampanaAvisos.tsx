import BotonConAyuda from './BotonConAyuda'
import { useCallback, useEffect, useState } from 'react'
import { Badge, Empty, Popover, Tag, Typography } from 'antd'
import { BellFilled, BellOutlined } from '@ant-design/icons'
import type { AvisoCampana, RecordatorioEscalafon } from '../../../shared/tipos'
import { fechaHora, numeroTicket, soloFecha } from '../utils/formato'
import './CampanaAvisos.css'

// Cada cuanto se revisan los avisos, ademas de con cada cambio en los tickets
const RECARGAR_MS = 2 * 60 * 1000

interface Props {
  // Abre el ticket en Atencion tecnica
  alAbrir: (ticketId: number) => void
  // Solo para el administrador: pasaron los meses sin actualizar el escalafon (null si no toca)
  escalafon?: RecordatorioEscalafon | null
  // Va a "Actualizar escalafon"
  alAbrirEscalafon?: () => void
}

// Campana del HelpDesk. Avisa los equipos que hay que devolver (se cumplio el plazo) y, al
// administrador, cuando pasaron los meses sin actualizar el escalafon. Es solo un recordatorio:
// el escalafon nuevo puede salir antes o despues.
// Cada aviso se quita solo (al marcar "Equipo devuelto" o al actualizar el escalafon): no hay que
// marcar nada como leido.
// Sin avisos: campana gris. Con avisos: campana amarilla y el numero en rojo.
function CampanaAvisos({ alAbrir, escalafon, alAbrirEscalafon }: Props): React.JSX.Element {
  const [avisos, setAvisos] = useState<AvisoCampana[]>([])
  const [abierta, setAbierta] = useState(false)

  const cargar = useCallback(async (): Promise<void> => {
    try {
      setAvisos(await window.api.listarAvisos())
    } catch {
      // Sin conexion: la campana queda con lo ultimo que tenia
    }
  }, [])

  useEffect(() => {
    // La primera carga va en una promesa: React no quiere cambios de estado directos en el efecto
    void Promise.resolve().then(cargar)
    const intervalo = setInterval(() => void cargar(), RECARGAR_MS)
    const dejarDeEscuchar = window.api.alCambiarTickets(() => {
      void cargar()
    })
    return () => {
      clearInterval(intervalo)
      dejarDeEscuchar()
    }
  }, [cargar])

  const cantidad = avisos.length + (escalafon ? 1 : 0)
  const hayAvisos = cantidad > 0

  const lista = (
    <div className="avisos-lista">
      {!hayAvisos ? (
        <Empty description="No hay avisos" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <>
          {escalafon && (
            <button
              type="button"
              className="aviso-elemento"
              onClick={() => {
                setAbierta(false)
                alAbrirEscalafon?.()
              }}
            >
              <span style={{ display: 'block' }}>
                <Tag color="blue">Escalafón</Tag>
                <b>Revisar si hay un escalafón nuevo</b>
              </span>
              <Typography.Text className="aviso-descripcion">
                {escalafon.ultima
                  ? `La última actualización fue el ${soloFecha(escalafon.ultima)}, hace más de ${escalafon.meses} meses.`
                  : 'Todavía no se ha cargado ningún escalafón.'}
              </Typography.Text>
            </button>
          )}
          {avisos.map((a) => (
            <button
              key={a.ticketId}
              type="button"
              className="aviso-elemento"
              onClick={() => {
                setAbierta(false)
                alAbrir(a.ticketId)
              }}
            >
              <span style={{ display: 'block' }}>
                <Tag color="red">Devolver equipo</Tag>
                <b>Ticket N.º {numeroTicket(a)}</b>
              </span>
              <Typography.Text className="aviso-descripcion">
                Se cumplió el plazo. Hay que devolver el equipo a {a.solicitante}.
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {fechaHora(a.fecha)}
              </Typography.Text>
            </button>
          ))}
        </>
      )}
    </div>
  )

  return (
    <Popover
      title={
        <div className="avisos-titulo">
          <BellOutlined /> Notificaciones
        </div>
      }
      classNames={{ root: 'avisos-panel' }}
      content={lista}
      trigger="click"
      placement="bottomRight"
      open={abierta}
      onOpenChange={setAbierta}
    >
      <Badge count={cantidad} offset={[-4, 4]}>
        <BotonConAyuda
          ayuda="Notificaciones"
          type="text"
          className={`avisos-campana${hayAvisos ? ' avisos-campana-activa' : ''}`}
          aria-label={`Notificaciones${hayAvisos ? ` (${cantidad})` : ', sin avisos'}`}
          aria-expanded={abierta}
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
