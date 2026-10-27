import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Card, Descriptions, Form, Input, Segmented, Space, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { ArrowLeftOutlined, SearchOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import type { EventoHistorial, Persona, TicketConsulta } from '../../../../shared/tipos'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../utils/formato'

// Sigue el orden de la hoja "Orden de trabajo" de TIC DIRACE.
// Se corrige solo el trabajo realizado por el técnico.
// La orden se busca de dos formas, con las mismas búsquedas de Consulta (tickets reales):
// - Por N.º de ticket: se va directo a esa orden.
// - Por cédula: salen los tickets de esa persona y se elige uno con "Modificar".
// Pendiente: guardar la corrección por IPC (todavía "Guardar cambios" no guarda).

type Modo = 'numero' | 'cedula'

// Lo que aún no tiene dato se muestra con un guion
const oGuion = (texto: string | null | undefined): string => texto || '-'

function Modificacion(): React.JSX.Element {
  const [modo, setModo] = useState<Modo>('numero')
  const [error, setError] = useState('')
  const [seleccionado, setSeleccionado] = useState<TicketConsulta | null>(null)
  const [historial, setHistorial] = useState<{ id: number; eventos: EventoHistorial[] } | null>(
    null
  )

  // Por N.º de ticket
  const [numero, setNumero] = useState('')
  const [buscando, setBuscando] = useState(false)
  // Número buscado que no existe ('' = sin aviso)
  const [noEncontrado, setNoEncontrado] = useState('')

  // Por cédula
  const [persona, setPersona] = useState<Persona | null>(null)
  const [busqueda, setBusqueda] = useState<{ cedula: string; tickets: TicketConsulta[] } | null>(
    null
  )

  async function buscar(): Promise<void> {
    if (!numero) return
    setBuscando(true)
    try {
      // "7" o "007" abren la orden 007
      const ticket = await window.api.ticketPorNumero(Number(numero))
      setSeleccionado(ticket)
      setNoEncontrado(ticket ? '' : numeroTicket(Number(numero)))
      setError('')
    } catch (err) {
      setError(`No se pudo buscar: ${limpiarError(err)}`)
    } finally {
      setBuscando(false)
    }
  }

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

  // Vuelve a la búsqueda: por cédula sigue la misma lista; por número se escribe otro
  function volver(): void {
    setSeleccionado(null)
    if (modo === 'numero') setNumero('')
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
    { title: 'Requerimiento', dataIndex: 'descripcion', ellipsis: true },
    {
      title: 'Estado',
      dataIndex: 'estado',
      width: 130,
      render: (estado: string) => <Tag color={colorEstado(estado)}>{estado}</Tag>
    },
    {
      title: 'Técnico',
      dataIndex: 'tecnico',
      width: 160,
      ellipsis: true,
      render: (t: string | null) => oGuion(t)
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
            <Descriptions.Item label="Técnico designado" span={2}>
              {oGuion(seleccionado.tecnico)}
            </Descriptions.Item>
            <Descriptions.Item label="Fecha de inicio">
              {inicio ? fechaHora(inicio) : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Fecha de culminación">
              {culminacion ? fechaHora(culminacion) : '-'}
            </Descriptions.Item>
          </Descriptions>

          <Form.Item label="Trabajo realizado" required style={{ marginTop: 24 }}>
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

  // Paso 1: buscar la orden que se quiere modificar, por número o por cédula.
  // Mientras se ve la orden, la búsqueda solo se oculta: al volver sigue la misma cédula.
  return (
    <>
      {seleccionado && orden(seleccionado)}
      <Card
        title="Modificación de órdenes de trabajo"
        style={{ display: seleccionado ? 'none' : undefined }}
      >
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Segmented<Modo>
            value={modo}
            onChange={setModo}
            options={[
              { value: 'numero', label: 'Por N.º de ticket' },
              { value: 'cedula', label: 'Por cédula' }
            ]}
          />
        </div>

        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

        {/* Por N.º de ticket: se va directo a la orden */}
        <div style={{ display: modo === 'numero' ? undefined : 'none' }}>
          <Form layout="vertical" style={{ maxWidth: 420, margin: '0 auto' }}>
            <Form.Item label="N.º de orden de trabajo">
              <Space.Compact style={{ width: '100%' }}>
                <Input
                  size="large"
                  value={numero}
                  onChange={(e) => {
                    setNumero(e.target.value.replace(/\D/g, ''))
                    setNoEncontrado('')
                  }}
                  onPressEnter={buscar}
                  placeholder="Ej.: 7"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                />
                <Button
                  size="large"
                  type="primary"
                  icon={<SearchOutlined />}
                  loading={buscando}
                  disabled={!numero}
                  onClick={buscar}
                >
                  Buscar
                </Button>
              </Space.Compact>
            </Form.Item>
          </Form>
          {noEncontrado && (
            <Alert
              type="warning"
              showIcon
              title={`No existe la orden de trabajo N.º ${noEncontrado}.`}
              style={{ maxWidth: 420, margin: '0 auto' }}
            />
          )}
        </div>

        {/* Por cédula: los tickets de esa persona, para elegir cuál modificar */}
        <div style={{ display: modo === 'cedula' ? undefined : 'none' }}>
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
              // Solo si la ventana es muy angosta aparece la barra; en pantalla completa cabe entera
              scroll={{ x: 800 }}
              locale={{ emptyText: 'Esta persona no tiene tickets.' }}
            />
          )}
        </div>
      </Card>
    </>
  )
}

export default Modificacion
