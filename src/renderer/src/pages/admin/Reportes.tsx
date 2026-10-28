import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  DatePicker,
  Form,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  message
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { FileExcelOutlined, FilePdfOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { ESTADOS, type TicketConsulta } from '../../../../shared/tipos'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../utils/formato'

// Reportes: los tickets registrados en un rango de fechas (por defecto, el mes actual), filtrados
// por estado, categoría y técnico. Lo que se ve en la tabla se guarda en Excel o en PDF.
// Las órdenes de trabajo se imprimen en Consulta (pedido de Rosa).

// Estados para el filtro, con el mismo nombre y color que en la base: EN_PROCESO se muestra "EN PROCESO"
const NOMBRES_ESTADO = Object.keys(ESTADOS).map((clave) => clave.replace('_', ' '))
const OPCIONES_ESTADO = Object.entries(ESTADOS).map(([clave, id]) => {
  const nombre = clave.replace('_', ' ')
  return { value: id, label: <Tag color={colorEstado(nombre)}>{nombre}</Tag> }
})

// Atajos del rango de fechas: un mes, un año o todo
const hoy = dayjs()
const PERIODOS: { label: string; value: [Dayjs, Dayjs] }[] = [
  { label: 'Este mes', value: [hoy.startOf('month'), hoy.endOf('month')] },
  {
    label: 'Mes anterior',
    value: [hoy.subtract(1, 'month').startOf('month'), hoy.subtract(1, 'month').endOf('month')]
  },
  { label: 'Este año', value: [hoy.startOf('year'), hoy.endOf('year')] },
  {
    label: 'Año anterior',
    value: [hoy.subtract(1, 'year').startOf('year'), hoy.subtract(1, 'year').endOf('year')]
  },
  // Todos los tickets: desde antes de que empezara el HelpDesk hasta hoy
  { label: 'Todos', value: [dayjs('2020-01-01'), hoy.endOf('day')] }
]

// Valor del filtro para "sin categoría" o "sin técnico" (tickets que todavía no lo tienen)
const SIN = '(sin asignar)'

// Opciones de un filtro con los valores que tienen los tickets del rango, en orden alfabético
function opciones(valores: (string | null)[]): { value: string; label: string }[] {
  return [...new Set(valores.map((v) => v ?? SIN))]
    .sort((a, b) => a.localeCompare(b))
    .map((v) => ({ value: v, label: v }))
}

function Reportes(): React.JSX.Element {
  const [aviso, contextoAviso] = message.useMessage()
  const [fechas, setFechas] = useState<[Dayjs, Dayjs]>([
    dayjs().startOf('month'),
    dayjs().endOf('month')
  ])
  const [estadoId, setEstadoId] = useState<number | undefined>()
  const [categoria, setCategoria] = useState<string | undefined>()
  const [tecnico, setTecnico] = useState<string | undefined>()
  // Tickets del rango de fechas, con la clave del rango del que son (si no coincide, está cargando)
  const [delRango, setDelRango] = useState<{ clave: string; tickets: TicketConsulta[] } | null>(
    null
  )
  const [error, setError] = useState('')
  // Lo que se está guardando: el reporte en Excel o en PDF
  const [guardando, setGuardando] = useState<'excel' | 'pdf' | null>(null)

  // Trae los tickets del rango. Se repite cuando cualquier PC registra o cambia un ticket.
  const [desde, hasta] = fechas
  const desdeIso = desde.startOf('day').toISOString()
  const hastaIso = hasta.add(1, 'day').startOf('day').toISOString()
  const clave = `${desdeIso}/${hastaIso}`
  useEffect(() => {
    let vigente = true
    const clave = `${desdeIso}/${hastaIso}`
    const cargar = (): void => {
      window.api
        .ticketsReporte(desdeIso, hastaIso)
        .then((tickets) => {
          if (!vigente) return
          setDelRango({ clave, tickets })
          setError('')
        })
        .catch((err) => {
          if (!vigente) return
          setDelRango({ clave, tickets: [] })
          setError(`No se pudieron cargar los tickets: ${limpiarError(err)}`)
        })
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [desdeIso, hastaIso])

  const cargando = delRango?.clave !== clave
  const todos = cargando ? [] : (delRango?.tickets ?? [])
  const tickets = todos.filter(
    (t) =>
      (estadoId === undefined || t.estadoId === estadoId) &&
      (categoria === undefined || (t.categoria ?? SIN) === categoria) &&
      (tecnico === undefined || (t.tecnico ?? SIN) === tecnico)
  )

  // Cuántos hay de cada estado entre los que se ven
  const porEstado = NOMBRES_ESTADO.map((nombre) => ({
    nombre,
    total: tickets.filter((t) => t.estado === nombre).length
  }))

  // Línea con los filtros usados, para el encabezado del Excel y del PDF
  const filtros = [
    `Del ${desde.format('DD/MM/YYYY')} al ${hasta.format('DD/MM/YYYY')}`,
    estadoId !== undefined && `Estado: ${NOMBRES_ESTADO[estadoId - 1]}`,
    categoria && `Categoría: ${categoria}`,
    tecnico && `Técnico: ${tecnico}`
  ]
    .filter(Boolean)
    .join(' · ')

  const conFiltros = estadoId !== undefined || categoria !== undefined || tecnico !== undefined

  // Excel o PDF de lo que se ve
  async function exportar(que: 'excel' | 'pdf'): Promise<void> {
    setGuardando(que)
    try {
      const datos = { filtros, tickets }
      const ruta =
        que === 'excel' ? await window.api.reporteExcel(datos) : await window.api.reportePdf(datos)
      // null: se canceló la ventana de guardar
      if (!ruta) return
      aviso.success({
        content: (
          <>
            Reporte guardado.{' '}
            <Button type="link" size="small" onClick={() => window.api.abrirArchivo(ruta)}>
              Abrir
            </Button>
          </>
        ),
        duration: 8
      })
    } catch (err) {
      aviso.error(`No se pudo guardar el reporte: ${limpiarError(err)}`)
    } finally {
      setGuardando(null)
    }
  }

  // En pantalla, la tabla solo muestra N.º, fecha y estado (pedido de Rosa). El Excel y el PDF
  // siguen con todas las columnas (main/reportes.ts).
  const columnas: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 80,
      render: (id: number) => <b>{numeroTicket(id)}</b>
    },
    {
      title: 'Fecha',
      dataIndex: 'creadoEn',
      width: 180,
      render: (f: string) => fechaHora(f)
    },
    {
      title: 'Estado',
      dataIndex: 'estado',
      render: (estado: string) => <Tag color={colorEstado(estado)}>{estado}</Tag>
    }
  ]

  return (
    <Card
      title="Reportes personalizados"
      extra={
        <Space>
          <Button
            icon={<FileExcelOutlined />}
            loading={guardando === 'excel'}
            disabled={cargando || guardando !== null}
            onClick={() => exportar('excel')}
          >
            Exportar a Excel
          </Button>
          <Button
            icon={<FilePdfOutlined />}
            loading={guardando === 'pdf'}
            disabled={cargando || guardando !== null}
            onClick={() => exportar('pdf')}
          >
            Exportar a PDF
          </Button>
        </Space>
      }
    >
      {contextoAviso}
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      <Form layout="vertical" style={{ marginBottom: 16 }}>
        <Space wrap align="end" size="middle">
          <Form.Item label="Fecha de registro" style={{ marginBottom: 0 }}>
            <DatePicker.RangePicker
              value={fechas}
              onChange={(valor) => valor?.[0] && valor[1] && setFechas([valor[0], valor[1]])}
              format="DD/MM/YYYY"
              allowClear={false}
              presets={PERIODOS}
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
          <Form.Item label="Categoría" style={{ marginBottom: 0 }}>
            <Select
              value={categoria}
              onChange={setCategoria}
              options={opciones(todos.map((t) => t.categoria))}
              placeholder="Todas"
              allowClear
              style={{ width: 160 }}
            />
          </Form.Item>
          <Form.Item label="Técnico" style={{ marginBottom: 0 }}>
            <Select
              value={tecnico}
              onChange={setTecnico}
              options={opciones(todos.map((t) => t.tecnico))}
              placeholder="Todos"
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: 220 }}
            />
          </Form.Item>
          <Button
            onClick={() => {
              setEstadoId(undefined)
              setCategoria(undefined)
              setTecnico(undefined)
            }}
            disabled={!conFiltros}
          >
            Quitar filtros
          </Button>
        </Space>
      </Form>

      {/* Resumen: el total y cuántos hay de cada estado */}
      <Space wrap size="large" style={{ marginBottom: 16 }}>
        <Statistic title="Total" value={tickets.length} loading={cargando} />
        {porEstado.map(({ nombre, total }) => (
          <Statistic
            key={nombre}
            title={<Tag color={colorEstado(nombre)}>{nombre}</Tag>}
            value={total}
            loading={cargando}
          />
        ))}
      </Space>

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
        locale={{
          emptyText: conFiltros
            ? 'No hay tickets con esos filtros.'
            : 'No hay tickets registrados en esas fechas.'
        }}
      />
    </Card>
  )
}

export default Reportes
