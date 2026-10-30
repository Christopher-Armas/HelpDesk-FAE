import { useEffect, useState } from 'react'
import { Button, Card, Descriptions, Space, Tag } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import {
  ESTADOS,
  type EventoHistorial,
  type LogosOrden,
  type TicketConsulta
} from '../../../shared/tipos'
import { colorEstado, estadoEquipo, fechaHora as fecha, numeroTicket } from '../utils/formato'
import BotonWhatsApp from './BotonWhatsApp'

interface Props {
  ticket: TicketConsulta
  // "Volver a la lista"
  alCerrar: () => void
  // Texto del botón para volver (en Consulta, "Volver a la lista")
  textoVolver?: string
  // Botones junto al de volver (en Consulta, "Imprimir orden")
  acciones?: React.ReactNode
  // Lo que va debajo de la orden (en Bajas, el motivo y "Dar de baja")
  children?: React.ReactNode
}

// Lo que falta se muestra con un guion
const oGuion = (texto: string | null): string => texto || '-'
// Nombre de quien dejó o retiró el equipo, con su cédula si se anotó (migración 025)
const conCedula = (nombre: string | null, cedula: string | null): string =>
  nombre ? (cedula ? `${nombre} (C.I. ${cedula})` : nombre) : '-'

// Logos del encabezado: se piden una sola vez y se reutilizan en cada orden que se abre
let pedidoLogos: Promise<LogosOrden> | null = null
const cargarLogos = (): Promise<LogosOrden> => {
  pedidoLogos ??= window.api.logosOrden().catch(() => {
    pedidoLogos = null
    return { escudo: '', fae: '' }
  })
  return pedidoLogos
}
const estiloLogo: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'contain' }

// Orden de trabajo en Consulta: SOLO LECTURA. Mismo estilo que Atención y Modificación, pero sin
// botones que cambien el ticket. Muestra todo lo que tiene la orden, sin el historial (pedido de
// Rosa); el historial solo se lee para sacar las fechas de inicio y culminación.
function OrdenConsulta({
  ticket,
  alCerrar,
  textoVolver = 'Volver a la lista',
  acciones,
  children
}: Props): React.JSX.Element {
  const [historial, setHistorial] = useState<{ id: number; eventos: EventoHistorial[] } | null>(
    null
  )
  const [logos, setLogos] = useState<LogosOrden | null>(null)

  useEffect(() => {
    let vigente = true
    cargarLogos().then((l) => vigente && setLogos(l))
    return () => {
      vigente = false
    }
  }, [])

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
  const conEquipo = ticket.equipoRecibidoEn || ticket.equipoModelo || ticket.equipoCodigo
  // Devuelto, por devolver o en TICs
  const equipo = estadoEquipo(ticket)

  return (
    <Card
      title={`Orden de trabajo N.º ${numeroTicket(ticket.id)} - Año ${dayjs(ticket.creadoEn).year()}`}
      extra={
        <Space wrap>
          <BotonWhatsApp ticket={ticket} />
          {acciones}
          <Button icon={<ArrowLeftOutlined />} onClick={alCerrar}>
            {textoVolver}
          </Button>
        </Space>
      }
      style={{ maxWidth: 760, margin: '0 auto' }}
    >
      {/* Encabezado de la hoja impresa: escudo del Ecuador, títulos y logo de la FAE */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: 8,
          marginBottom: 24,
          border: '2px solid currentColor',
          textAlign: 'center',
          fontWeight: 'bold'
        }}
      >
        <div style={{ width: 72, height: 72, flexShrink: 0 }}>
          {logos?.escudo && <img src={logos.escudo} alt="Escudo del Ecuador" style={estiloLogo} />}
        </div>
        <div style={{ flex: 1 }}>
          <div>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</div>
          <div>DEPARTAMENTO TIC - SOPORTE DIRACE</div>
          <div>
            ORDEN DE TRABAJO Nº {numeroTicket(ticket.id)} &nbsp; AÑO {dayjs(ticket.creadoEn).year()}
          </div>
        </div>
        <div style={{ width: 72, height: 72, flexShrink: 0 }}>
          {logos?.fae && <img src={logos.fae} alt="Logo de la FAE" style={estiloLogo} />}
        </div>
      </div>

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
          <Descriptions.Item label="Código del equipo" span={2}>
            {oGuion(ticket.equipoCodigo)}
          </Descriptions.Item>
          <Descriptions.Item label="Modelo" span={2}>
            {oGuion(ticket.equipoModelo)}
          </Descriptions.Item>
          <Descriptions.Item label="Lo dejó" span={2}>
            {conCedula(ticket.equipoEntregadoPor, ticket.equipoEntregadoCedula)}
          </Descriptions.Item>
          <Descriptions.Item label="En TICs desde" span={2}>
            {ticket.equipoRecibidoEn ? fecha(ticket.equipoRecibidoEn) : '-'}
          </Descriptions.Item>
          {/* Entregado al solucionar (013) o devuelto sin solución (008): cuándo y quién se lo llevó
              (con su cédula desde la 025); si se devolvió, el motivo */}
          {ticket.equipoDevueltoEn && (
            <>
              <Descriptions.Item
                label={ticket.estadoId === ESTADOS.SOLUCIONADO ? 'Entregado' : 'Devuelto'}
                span={2}
              >
                {fecha(ticket.equipoDevueltoEn)}
              </Descriptions.Item>
              {ticket.equipoRetiradoPor && (
                <Descriptions.Item label="Se lo llevó" span={2}>
                  {conCedula(ticket.equipoRetiradoPor, ticket.equipoRetiradoCedula)}
                </Descriptions.Item>
              )}
              {ticket.motivoDevolucion && (
                <Descriptions.Item label="Motivo de la devolución" span={2}>
                  {ticket.motivoDevolucion}
                </Descriptions.Item>
              )}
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
      {children}
    </Card>
  )
}

export default OrdenConsulta
