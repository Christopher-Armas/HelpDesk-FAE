import { useEffect, useState } from 'react'
import { Button, Card, Descriptions, Tag } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import type { EventoHistorial, TicketConsulta } from '../../../shared/tipos'
import { colorEstado, estadoEquipo, fechaHora as fecha, numeroTicket } from '../utils/formato'

interface Props {
  ticket: TicketConsulta
  // "Volver a la lista"
  alCerrar: () => void
}

// Lo que falta se muestra con un guion
const oGuion = (texto: string | null): string => texto || '-'

// Orden de trabajo en Consulta: SOLO LECTURA. Mismo estilo que Atención y Modificación, pero sin
// botones que cambien el ticket. Muestra todo lo que tiene la orden, sin el historial (pedido de
// Rosa); el historial solo se lee para sacar las fechas de inicio y culminación.
function OrdenConsulta({ ticket, alCerrar }: Props): React.JSX.Element {
  const [historial, setHistorial] = useState<{ id: number; eventos: EventoHistorial[] } | null>(
    null
  )

  useEffect(() => {
    let vigente = true
    window.api
      .historialTicket(ticket.id)
      .then((eventos) => vigente && setHistorial({ id: ticket.id, eventos }))
      .catch(() => vigente && setHistorial({ id: ticket.id, eventos: [] }))
    return () => {
      vigente = false
    }
  }, [ticket])

  const eventos = historial?.id === ticket.id ? historial.eventos : []
  // Fecha de inicio: cuando el técnico lo tomó por primera vez; culminación: cuando se cerró
  const inicio = eventos.find((e) => e.estado === 'EN PROCESO')?.fecha
  const culminacion = eventos.find(
    (e) => e.estado === 'SOLUCIONADO' || e.estado === 'ANULADO'
  )?.fecha
  const conEquipo = ticket.equipoRecibidoEn || ticket.equipoModelo
  // Devuelto, por devolver o en TICs
  const equipo = estadoEquipo(ticket)

  return (
    <Card
      title={`Orden de trabajo N.º ${numeroTicket(ticket.id)} - Año ${dayjs(ticket.creadoEn).year()}`}
      extra={
        <Button icon={<ArrowLeftOutlined />} onClick={alCerrar}>
          Volver a la lista
        </Button>
      }
      style={{ maxWidth: 760, margin: '0 auto' }}
    >
      <Descriptions
        title="Identificación del usuario solicitante"
        bordered
        size="small"
        column={{ xs: 1, sm: 2 }}
        extra={<Tag color={colorEstado(ticket.estado)}>{ticket.estado}</Tag>}
      >
        <Descriptions.Item label="Usuario" span={2}>
          {ticket.solicitante}
        </Descriptions.Item>
        <Descriptions.Item label="Cédula">{ticket.cedula}</Descriptions.Item>
        <Descriptions.Item label="Teléfono">{ticket.telefono}</Descriptions.Item>
        <Descriptions.Item label="Reparto" span={2}>
          {ticket.reparto}
        </Descriptions.Item>
        <Descriptions.Item label="Fecha">
          {dayjs(ticket.creadoEn).format('DD/MM/YYYY')}
        </Descriptions.Item>
        <Descriptions.Item label="Hora">{dayjs(ticket.creadoEn).format('HH:mm')}</Descriptions.Item>
        <Descriptions.Item label="Requerimiento / Reporte de falla" span={2}>
          {ticket.descripcion}
        </Descriptions.Item>
      </Descriptions>

      {conEquipo && (
        <Descriptions
          title="Equipo"
          bordered
          size="small"
          column={{ xs: 1, sm: 2 }}
          style={{ marginTop: 24 }}
          extra={equipo && <Tag color={equipo.color}>{equipo.texto}</Tag>}
        >
          <Descriptions.Item label="Modelo" span={2}>
            {oGuion(ticket.equipoModelo)}
          </Descriptions.Item>
          <Descriptions.Item label="Lo dejó" span={2}>
            {oGuion(ticket.equipoEntregadoPor)}
          </Descriptions.Item>
          <Descriptions.Item label="En TICs desde" span={2}>
            {ticket.equipoRecibidoEn ? fecha(ticket.equipoRecibidoEn) : '-'}
          </Descriptions.Item>
          {/* Entregado al solucionar (013): quién se lo llevó */}
          {ticket.equipoDevueltoEn && ticket.equipoRetiradoPor && (
            <>
              <Descriptions.Item label="Entregado" span={2}>
                {fecha(ticket.equipoDevueltoEn)}
              </Descriptions.Item>
              <Descriptions.Item label="Se lo llevó" span={2}>
                {ticket.equipoRetiradoPor}
              </Descriptions.Item>
            </>
          )}
          {/* Devuelto sin solución (008): el motivo */}
          {ticket.equipoDevueltoEn && !ticket.equipoRetiradoPor && (
            <>
              <Descriptions.Item label="Devuelto" span={2}>
                {fecha(ticket.equipoDevueltoEn)}
              </Descriptions.Item>
              <Descriptions.Item label="Motivo de la devolución" span={2}>
                {oGuion(ticket.motivoDevolucion)}
              </Descriptions.Item>
            </>
          )}
        </Descriptions>
      )}

      <Descriptions
        title="Mantenimiento TIC DIRACE"
        bordered
        size="small"
        column={{ xs: 1, sm: 2 }}
        style={{ marginTop: 24 }}
      >
        <Descriptions.Item label="Técnico designado" span={2}>
          {oGuion(ticket.tecnico)}
        </Descriptions.Item>
        <Descriptions.Item label="Fecha de inicio">
          {inicio ? fecha(inicio) : '-'}
        </Descriptions.Item>
        <Descriptions.Item label="Fecha de culminación">
          {culminacion ? fecha(culminacion) : '-'}
        </Descriptions.Item>
        <Descriptions.Item label="Categoría" span={2}>
          {oGuion(ticket.categoria)}
        </Descriptions.Item>
        <Descriptions.Item label="Falla encontrada" span={2}>
          {oGuion(ticket.fallaEncontrada)}
        </Descriptions.Item>
        <Descriptions.Item label="Solución aplicada" span={2}>
          {oGuion(ticket.solucion)}
        </Descriptions.Item>
        {ticket.motivoEspera && (
          <Descriptions.Item label="En espera por" span={2}>
            {ticket.motivoEspera}
          </Descriptions.Item>
        )}
        {ticket.archivadoEn && (
          <Descriptions.Item label="Archivado" span={2}>
            {fecha(ticket.archivadoEn)}
          </Descriptions.Item>
        )}
        {ticket.motivoAnulacion && (
          <Descriptions.Item label="Motivo de la anulación" span={2}>
            {ticket.motivoAnulacion}
          </Descriptions.Item>
        )}
      </Descriptions>
    </Card>
  )
}

export default OrdenConsulta
