import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Card, Descriptions, Form, Input, Space, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { ArrowLeftOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import SelectorTecnico from '../../components/SelectorTecnico'
import type { EventoHistorial, Persona, TicketConsulta } from '../../../../shared/tipos'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../utils/formato'

// Sigue el orden de la hoja "Orden de trabajo" de TIC DIRACE.
// Se corrigen el técnico designado y el trabajo realizado.
// La orden se busca solo por cédula (pedido de Rosa, 2026-10-27; antes también por N.º): salen los
// tickets reales de esa persona y se elige uno con "Modificar".
// Pendiente: guardar la corrección por IPC (todavía "Guardar cambios" no guarda).

function Modificacion(): React.JSX.Element {
  const [error, setError] = useState('')
  const [seleccionado, setSeleccionado] = useState<TicketConsulta | null>(null)
  const [historial, setHistorial] = useState<{ id: number; eventos: EventoHistorial[] } | null>(
    null
  )

  const [persona, setPersona] = useState<Persona | null>(null)
  const [busqueda, setBusqueda] = useState<{ cedula: string; tickets: TicketConsulta[] } | null>(
    null
  )

  // CampoCedula avisa con la persona encontrada, o null si la cédula cambia o no consta
  const alPersona = useCallback((p: Persona | null) => setPersona(p), [])
  const cedula = persona?.cedula ?? null

  // Tickets de la persona. Se repite cuando cualquier PC registra o cambia un ticket.
  useEffect(() => {
    if (!cedula) return
    let vigente = true
    const cargar = (): void => {
      window.api
        .ticketsDePersona(cedula)
        .then((tickets) => {
          if (!vigente) return
          setBusqueda({ cedula, tickets })
          setError('')
        })
        .catch((err) => vigente && setError(`No se pudo buscar: ${limpiarError(err)}`))
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [cedula])

  const tickets = cedula && busqueda?.cedula === cedula ? busqueda.tickets : []
  const cargando = cedula !== null && busqueda?.cedula !== cedula && !error

  // Las fechas de inicio y culminación salen del historial de la orden abierta
  useEffect(() => {
    if (!seleccionado) return
    let vigente = true
    const id = seleccionado.id
    window.api
      .historialTicket(id)
      .then((eventos) => vigente && setHistorial({ id, eventos }))
      .catch(() => vigente && setHistorial({ id, eventos: [] }))
    return () => {
      vigente = false
    }
  }, [seleccionado])

  // Vuelve a la búsqueda: sigue la misma persona con su lista
  function volver(): void {
    setSeleccionado(null)
  }

  const columnas: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 60,
      render: (id: number) => <b>{numeroTicket(id)}</b>
    },
    {
      title: 'Fecha',
      dataIndex: 'creadoEn',
      width: 140,
      render: (f: string) => fechaHora(f)
    },
    // La lista solo muestra N.º, fecha y estado (pedido de Rosa): el requerimiento, el técnico y lo
    // demás se ven al entrar a la orden con "Modificar"
    {
      title: 'Estado',
      dataIndex: 'estado',
      render: (estado: string) => <Tag color={colorEstado(estado)}>{estado}</Tag>
    },
    {
      title: '',
      key: 'accion',
      width: 90,
      render: (_: unknown, t: TicketConsulta) => (
        <Button type="link" onClick={() => setSeleccionado(t)}>
          Modificar
        </Button>
      )
    }
  ]

  // Paso 2: la orden de trabajo buscada, con lo del técnico para corregir
  function orden(seleccionado: TicketConsulta): React.JSX.Element {
    const eventos = historial?.id === seleccionado.id ? historial.eventos : []
    const inicio = eventos.find((e) => e.estado === 'EN PROCESO')?.fecha
    const culminacion = eventos.find(
      (e) => e.estado === 'SOLUCIONADO' || e.estado === 'ANULADO'
    )?.fecha
    return (
      <Card
        title={`Orden de trabajo N.º ${numeroTicket(seleccionado.id)} - Año ${dayjs(seleccionado.creadoEn).year()}`}
        extra={
          <Button icon={<ArrowLeftOutlined />} onClick={volver}>
            Buscar otra orden
          </Button>
        }
        style={{ maxWidth: 760, margin: '0 auto' }}
      >
        {/* key: al elegir otra orden, el formulario se llena de nuevo */}
        <Form layout="vertical" key={seleccionado.id}>
          <Descriptions
            title="Identificación del usuario solicitante"
            bordered
            size="small"
            column={{ xs: 1, sm: 2 }}
            extra={<Tag color={colorEstado(seleccionado.estado)}>{seleccionado.estado}</Tag>}
          >
            <Descriptions.Item label="Usuario" span={2}>
              {seleccionado.solicitante}
            </Descriptions.Item>
            <Descriptions.Item label="Dirección / Dpto.">{seleccionado.reparto}</Descriptions.Item>
            <Descriptions.Item label="Teléfono">{seleccionado.telefono}</Descriptions.Item>
            <Descriptions.Item label="Fecha">
              {dayjs(seleccionado.creadoEn).format('DD/MM/YYYY')}
            </Descriptions.Item>
            <Descriptions.Item label="Hora">
              {dayjs(seleccionado.creadoEn).format('HH:mm')}
            </Descriptions.Item>
            <Descriptions.Item label="Requerimiento / Reporte de falla" span={2}>
              {seleccionado.descripcion}
            </Descriptions.Item>
          </Descriptions>

          <Descriptions
            title="Mantenimiento TIC DIRACE"
            bordered
            size="small"
            column={{ xs: 1, sm: 2 }}
            style={{ marginTop: 24 }}
          >
            <Descriptions.Item label="Fecha de inicio">
              {inicio ? fechaHora(inicio) : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Fecha de culminación">
              {culminacion ? fechaHora(culminacion) : '-'}
            </Descriptions.Item>
          </Descriptions>

          <Form.Item
            label="Técnico designado"
            name="tecnicoId"
            initialValue={seleccionado.tecnicoId ?? undefined}
            required
            style={{ marginTop: 24 }}
          >
            <SelectorTecnico alError={setError} />
          </Form.Item>

          <Form.Item label="Trabajo realizado" required>
            <Input.TextArea
              defaultValue={seleccionado.solucion ?? ''}
              autoSize={{ minRows: 3 }}
              placeholder="Ej.: se cambió el tóner y se imprimió una página de prueba"
            />
          </Form.Item>

          <Space>
            <Button type="primary">Guardar cambios</Button>
            <Button onClick={volver}>Cancelar</Button>
          </Space>
        </Form>
      </Card>
    )
  }

  // Paso 1: buscar por cédula la orden que se quiere modificar.
  // Mientras se ve la orden, la búsqueda solo se oculta: al volver sigue la misma cédula.
  return (
    <>
      {seleccionado && orden(seleccionado)}
      <Card
        title="Modificación de órdenes de trabajo"
        style={{ display: seleccionado ? 'none' : undefined }}
      >
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

        {/* Por cédula: los tickets de esa persona, para elegir cuál modificar */}
        <div>
          <Form layout="vertical" style={{ maxWidth: 420, margin: '0 auto' }}>
            <Form.Item label="Cédula del solicitante">
              <CampoCedula onPersona={alPersona} />
            </Form.Item>
          </Form>

          {persona && (
            <Table
              rowKey="id"
              size="middle"
              loading={cargando}
              dataSource={tickets}
              columns={columnas}
              pagination={{ pageSize: 15, hideOnSinglePage: true }}
              tableLayout="fixed"
              // Solo tres columnas: la tabla va centrada y no tan ancha
              style={{ maxWidth: 640, margin: '0 auto' }}
              locale={{ emptyText: 'Esta persona no tiene tickets.' }}
            />
          )}
        </div>
      </Card>
    </>
  )
}

export default Modificacion
