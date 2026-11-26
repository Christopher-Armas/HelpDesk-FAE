import { useEffect, useState } from 'react'
import { Button, Card, Descriptions, Space, Tag } from 'antd'
import { ArrowLeftOutlined, FileTextOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import {
  ESTADOS,
  type EventoHistorial,
  type LogosOrden,
  type TicketConsulta
} from '../../../shared/tipos'
import { colorEstado, fechaHora as fecha, numeroTicket, situacionEquipo } from '../utils/formato'
import TituloWidget from './TituloWidget'

interface Props {
  ticket: TicketConsulta
  // "Volver a la lista"
  alCerrar: () => void
  // Texto del boton para volver (en Consulta, "Volver a la lista")
  textoVolver?: string
  // Botones junto al de volver (en Consulta, "Imprimir orden")
  acciones?: React.ReactNode
  // Lo que va debajo de la orden (en Bajas, el motivo y "Dar de baja")
  children?: React.ReactNode
}

// Lo que falta se muestra con un guion
const oGuion = (texto: string | null): string => texto || '-'
// Nombre de quien dejo o retiro el equipo, con su cedula si se anoto (migracion 025)
const conCedula = (nombre: string | null, cedula: string | null): string =>
  nombre ? (cedula ? `${nombre} (C.I. ${cedula})` : nombre) : '-'

// Logos del encabezado: se piden una sola vez y se reutilizan en cada orden que se abre
let pedidoLogos: Promise<LogosOrden> | null = null
const cargarLogos = (): Promise<LogosOrden> => {
  pedidoLogos ??= window.api.logosOrden().catch(() => {
    pedidoLogos = null
    return { logo: '', marcaAgua: '' }
  })
  return pedidoLogos
}
const estiloLogo: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'contain' }

// Orden de trabajo en Consulta: SOLO LECTURA. Mismo estilo que Atencion y Modificacion, pero sin
// botones que cambien el ticket. Muestra todo lo que tiene la orden, sin el historial;
// el historial solo se lee para sacar las fechas de inicio y culminacion.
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
    void cargarLogos().then((l) => vigente && setLogos(l))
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
  // Fecha de inicio: cuando el tecnico lo tomo por primera vez; culminacion: cuando se cerro
  const inicio = eventos.find((e) => e.estado === 'SIENDO ATENDIDO')?.fecha
  const culminacion = eventos.find(
    (e) => e.estado === 'SOLUCIONADO' || e.estado === 'ANULADO' || e.estado === 'NO SOLUCIONADO'
  )?.fecha
  const conEquipo = ticket.equipoRecibidoEn || ticket.equipoModelo || ticket.equipoCodigo
  // Donde esta el equipo: sin equipo, en TICs, por devolver, entregado o devuelto
  const equipo = situacionEquipo(ticket)

  return (
    <div className="vista-orden-consulta">
      <div className="acciones-orden-consulta">
        <Button icon={<ArrowLeftOutlined />} onClick={alCerrar}>
          {textoVolver}
        </Button>
        <Space wrap>{acciones}</Space>
      </div>
      <Card
        className="hoja-trabajo-consulta"
        title={
          <TituloWidget
            icono={<FileTextOutlined />}
          >{`Orden de trabajo N.º ${numeroTicket(ticket)}`}</TituloWidget>
        }
      >
        {logos?.marcaAgua && (
          <div className="fondo-hoja-trabajo" aria-hidden="true">
            <img src={logos.marcaAgua} alt="" />
          </div>
        )}
        <div className="encabezado-hoja-trabajo">
          <div className="logo-hoja-trabajo">
            {logos?.logo && (
              <img src={logos.logo} alt="Fuerza Aérea Ecuatoriana" style={estiloLogo} />
            )}
          </div>
          <div>FUERZA AÉREA ECUATORIANA</div>
          <div>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</div>
          <div>DEPARTAMENTO TIC - SOPORTE DIRACE</div>
          <div>HOJA DE TRABAJO - TICKET N.º {numeroTicket(ticket)}</div>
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
          <Descriptions.Item label="Hora">
            {dayjs(ticket.creadoEn).format('HH:mm')}
          </Descriptions.Item>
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
            extra={<Tag color={equipo.etiqueta}>{equipo.texto}</Tag>}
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
            {/* Entregado al solucionar (013) o devuelto sin solucion (008): cuando y quien se lo llevo
              (con su cedula desde la 025); si se devolvio, el motivo */}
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
          {/* Desde 2026-11-26 se escriben en un solo campo: si son iguales, una sola fila */}
          {ticket.fallaEncontrada && ticket.fallaEncontrada === ticket.solucion ? (
            <Descriptions.Item label="Falla y solución" span={2}>
              {ticket.solucion}
            </Descriptions.Item>
          ) : (
            <>
              <Descriptions.Item label="Falla encontrada" span={2}>
                {oGuion(ticket.fallaEncontrada)}
              </Descriptions.Item>
              <Descriptions.Item label="Solución aplicada" span={2}>
                {oGuion(ticket.solucion)}
              </Descriptions.Item>
            </>
          )}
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
    </div>
  )
}

export default OrdenConsulta
