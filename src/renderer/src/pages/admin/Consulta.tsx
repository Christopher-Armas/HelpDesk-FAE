import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  DatePicker,
  Descriptions,
  Form,
  Select,
  Space,
  Table,
  Tag
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs, { type Dayjs } from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import OrdenConsulta from '../../components/OrdenConsulta'
import { ESTADOS, type Persona, type TicketConsulta } from '../../../../shared/tipos'
import {
  colorEstado,
  estadoEquipo,
  fechaHora,
  limpiarError,
  numeroTicket
} from '../../utils/formato'

// Estados para el filtro, con el mismo nombre y color que en la base: EN_PROCESO se muestra "EN PROCESO"
const OPCIONES_ESTADO = Object.entries(ESTADOS).map(([clave, id]) => {
  const nombre = clave.replace('_', ' ')
  return { value: id, label: <Tag color={colorEstado(nombre)}>{nombre}</Tag> }
})

// Consulta: se escribe la cédula y salen todos los tickets de esa persona, de cualquier estado
// (también los solucionados y anulados). Se pueden filtrar por fecha de registro y por estado.
// Es SOLO PARA CONSULTAR: no hay botones que cambien el ticket.
// Mismo estilo que Modificación (pantalla de Rosa): lista en una tarjeta con "Ver" en cada fila,
// y la orden de trabajo se abre en lugar de la lista, con "Volver a la lista".
function Consulta(): React.JSX.Element {
  const [persona, setPersona] = useState<Persona | null>(null)
  // Tickets de la persona, guardados junto a su cédula para no mezclar con una búsqueda vieja
  const [busqueda, setBusqueda] = useState<{ cedula: string; tickets: TicketConsulta[] } | null>(
    null
  )
  const [error, setError] = useState('')
  const [fechas, setFechas] = useState<[Dayjs | null, Dayjs | null] | null>(null)
  const [estadoId, setEstadoId] = useState<number | undefined>()
  const [seleccionado, setSeleccionado] = useState<number | null>(null)

  // CampoCedula avisa con la persona encontrada, o null si la cédula cambia o no consta
  const alPersona = useCallback((p: Persona | null) => {
    setPersona(p)
    setSeleccionado(null)
  }, [])

  const cedula = persona?.cedula ?? null

  // Trae los tickets de la persona. Se repite cuando cualquier PC registra o cambia un ticket.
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
        .catch((err) => vigente && setError(`No se pudo consultar: ${limpiarError(err)}`))
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [cedula])

  const todos = cedula && busqueda?.cedula === cedula ? busqueda.tickets : []
  const cargando = cedula !== null && busqueda?.cedula !== cedula && !error

  // Filtros de fecha (día completo) y estado, sobre los tickets de la persona
  const [desde, hasta] = fechas ?? [null, null]
  const tickets = todos.filter((t) => {
    const fecha = dayjs(t.creadoEn)
    if (desde && fecha.isBefore(desde.startOf('day'))) return false
    if (hasta && fecha.isAfter(hasta.endOf('day'))) return false
    return estadoId === undefined || t.estadoId === estadoId
  })
  const ticketAbierto = todos.find((t) => t.id === seleccionado) ?? null

  // La tabla siempre cabe en el ancho de la pantalla: los textos largos se cortan con "…"
  // y al pasar el mouse se ve el texto completo.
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
    { title: 'Problema', dataIndex: 'descripcion', ellipsis: true },
    {
      title: 'Estado',
      dataIndex: 'estado',
      width: 130,
      render: (estado: string) => <Tag color={colorEstado(estado)}>{estado}</Tag>
    },
    {
      // ¿Se devolvió el equipo que dejaron en TICs?
      title: 'Equipo',
      key: 'equipo',
      width: 120,
      render: (_: unknown, t: TicketConsulta) => {
        const equipo = estadoEquipo(t)
        return equipo ? <Tag color={equipo.color}>{equipo.texto}</Tag> : '-'
      }
    },
    {
      title: 'Categoría',
      dataIndex: 'categoria',
      width: 120,
      ellipsis: true,
      render: (c: string | null) => c ?? '-'
    },
    {
      title: 'Técnico',
      dataIndex: 'tecnico',
      width: 160,
      ellipsis: true,
      render: (t: string | null) => t ?? '-'
    },
    {
      title: '',
      key: 'accion',
      width: 70,
      render: (_: unknown, t: TicketConsulta) => (
        <Button type="link" onClick={() => setSeleccionado(t.id)}>
          Ver
        </Button>
      )
    }
  ]

  return (
    <>
      {/* Orden de trabajo abierta: reemplaza a la lista */}
      {ticketAbierto && (
        <OrdenConsulta ticket={ticketAbierto} alCerrar={() => setSeleccionado(null)} />
      )}

      {/* La lista solo se oculta: al volver sigue la misma cédula con sus filtros */}
      <Card title="Consulta de tickets" style={{ display: ticketAbierto ? 'none' : undefined }}>
        {/* La cédula va centrada */}
        <Form layout="vertical" style={{ maxWidth: 420, margin: '0 auto' }}>
          <Form.Item label="Cédula del solicitante">
            <CampoCedula onPersona={alPersona} />
          </Form.Item>
        </Form>

        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

        {persona && (
          <>
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label="Usuario" span={2}>
                {persona.grado} {persona.nombres}
              </Descriptions.Item>
              <Descriptions.Item label="Reparto">{persona.reparto}</Descriptions.Item>
              <Descriptions.Item label="Tickets">{todos.length}</Descriptions.Item>
            </Descriptions>

            <Form layout="vertical" style={{ margin: '16px 0' }}>
              <Space wrap align="end" size="middle">
                <Form.Item label="Fecha de registro" style={{ marginBottom: 0 }}>
                  <DatePicker.RangePicker
                    value={fechas}
                    onChange={(valor) => setFechas(valor)}
                    format="DD/MM/YYYY"
                    placeholder={['Desde', 'Hasta']}
                    allowEmpty={[true, true]}
                  />
                </Form.Item>
                <Form.Item label="Estado" style={{ marginBottom: 0 }}>
                  <Select
                    value={estadoId}
                    onChange={setEstadoId}
                    options={OPCIONES_ESTADO}
                    placeholder="Todos"
                    allowClear
                    style={{ width: 160 }}
                  />
                </Form.Item>
                <Button
                  onClick={() => {
                    setFechas(null)
                    setEstadoId(undefined)
                  }}
                  disabled={!fechas && estadoId === undefined}
                >
                  Quitar filtros
                </Button>
              </Space>
            </Form>

            <Table
              rowKey="id"
              size="middle"
              loading={cargando}
              dataSource={tickets}
              columns={columnas}
              pagination={{ pageSize: 15, hideOnSinglePage: true }}
              tableLayout="fixed"
              // Solo si la ventana es muy angosta aparece la barra; en pantalla completa cabe entera
              scroll={{ x: 900 }}
              locale={{
                emptyText:
                  todos.length === 0
                    ? 'Esta persona no tiene tickets.'
                    : 'No hay tickets con esos filtros.'
              }}
            />
          </>
        )}
      </Card>
    </>
  )
}

export default Consulta
