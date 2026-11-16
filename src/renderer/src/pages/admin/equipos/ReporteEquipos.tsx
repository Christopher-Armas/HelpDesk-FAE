import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Input,
  Row,
  Select,
  Space,
  Table,
  Tag,
  message
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  BarChartOutlined,
  DatabaseOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  FilterOutlined,
  InboxOutlined,
  QuestionCircleOutlined,
  ToolOutlined,
  UserOutlined
} from '@ant-design/icons'
import type { Equipo, SituacionEquipo } from '../../../../../shared/tipos'
import { SITUACIONES_EQUIPO } from '../../../../../shared/tipos'
import { TIPOS_EQUIPO } from '../../../../../shared/plantillaEquipos'
import TituloWidget from '../../../components/TituloWidget'
import CifraWidget from '../../../components/CifraWidget'
import { limpiarError } from '../../../utils/formato'

// Reporte de equipos (Control de equipos, pedido de Christopher, 2026-11-16): como "Reporte
// personalizado" de tickets, pero de los equipos. Se eligen los filtros, se ve la lista con sus
// cifras y se descarga en Excel (todos los datos y una hoja de resumen) o en PDF. Solo el
// administrador.

const COLOR: Record<SituacionEquipo, string> = {
  ASIGNADO: 'green',
  'EN BODEGA': 'blue',
  'EN REPARACIÓN': 'orange',
  'SIN CUSTODIO': 'gold',
  BAJA: 'red'
}

interface Filtros {
  situaciones: SituacionEquipo[]
  repartos: string[]
  directorias: string[]
  tipos: string[]
  propiedad: string | null
  conexion: string | null
  directorioActivo: string | null
  texto: string
}

const SIN_FILTROS: Filtros = {
  // Por defecto, los equipos en uso: todos menos los de baja
  situaciones: ['ASIGNADO', 'EN BODEGA', 'EN REPARACIÓN', 'SIN CUSTODIO'],
  repartos: [],
  directorias: [],
  tipos: [],
  propiedad: null,
  conexion: null,
  directorioActivo: null,
  texto: ''
}

const SIN_DATO = '(sin dato)'
const opciones = (valores: string[]): { value: string; label: string }[] =>
  valores.map((v) => ({ value: v, label: v }))

// La línea que dice qué lleva el reporte, en palabras
function lineaDe(f: Filtros): string {
  const partes = [
    f.situaciones.length === SITUACIONES_EQUIPO.length
      ? 'Todas las situaciones'
      : `Situación: ${f.situaciones.join(', ')}`,
    f.repartos.length && `Reparto: ${f.repartos.join(', ')}`,
    f.directorias.length && `Directoría: ${f.directorias.join(', ')}`,
    f.tipos.length && `Tipo: ${f.tipos.join(', ')}`,
    f.propiedad && `Propiedad: ${f.propiedad}`,
    f.conexion && `Conexión: ${f.conexion}`,
    f.directorioActivo && `Directorio Activo: ${f.directorioActivo}`,
    f.texto.trim() && `Búsqueda: ${f.texto.trim()}`
  ]
  return partes.filter(Boolean).join('. ')
}

function ReporteEquipos(): React.JSX.Element {
  const [aviso, contextoAviso] = message.useMessage()
  const [todos, setTodos] = useState<Equipo[] | null>(null)
  const [f, setF] = useState<Filtros>(SIN_FILTROS)
  const [guardando, setGuardando] = useState<'excel' | 'pdf' | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api
      .equiposDelPanel('', null)
      .then(setTodos)
      .catch((err) => setError(`No se pudieron cargar los equipos: ${limpiarError(err)}`))
  }, [])

  const lista = useMemo(() => {
    const t = f.texto.trim().toUpperCase()
    return (todos ?? []).filter(
      (e) =>
        f.situaciones.includes(e.situacion) &&
        (!f.repartos.length || f.repartos.includes(e.reparto)) &&
        (!f.directorias.length || f.directorias.includes(e.directoria ?? SIN_DATO)) &&
        (!f.tipos.length || f.tipos.includes(e.tipo ?? SIN_DATO)) &&
        (!f.propiedad || e.propiedad === f.propiedad) &&
        (!f.conexion || (e.conexion ?? SIN_DATO) === f.conexion) &&
        (!f.directorioActivo || (e.directorioActivo ?? SIN_DATO) === f.directorioActivo) &&
        (!t ||
          [
            e.codigoTic,
            e.codigo,
            e.serial,
            e.custodio,
            e.responsableCedula,
            e.marca,
            e.modelo,
            e.procesador,
            e.sistema,
            e.ip,
            e.nombre,
            e.usuario
          ].some((x) => (x ?? '').toUpperCase().includes(t)))
    )
  }, [todos, f])

  // Los valores que existen, para las listas de los filtros
  const valores = (dato: (e: Equipo) => string | null): string[] =>
    [...new Set((todos ?? []).map((e) => dato(e) ?? SIN_DATO))].sort()

  const cuenta = (s: SituacionEquipo): number => lista.filter((e) => e.situacion === s).length

  async function exportar(formato: 'excel' | 'pdf'): Promise<void> {
    setGuardando(formato)
    try {
      const ruta = await window.api.reporteEquipos(
        formato,
        lista.map((e) => e.id),
        lineaDe(f)
      )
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

  const cambiar = <K extends keyof Filtros>(clave: K, valor: Filtros[K]): void =>
    setF((x) => ({ ...x, [clave]: valor }))

  const columnas: ColumnsType<Equipo> = [
    {
      title: 'Código TIC',
      dataIndex: 'codigoTic',
      width: 105,
      render: (c: string) => <b>{c}</b>
    },
    { title: 'Código del bien', dataIndex: 'codigo', width: 150, render: (c) => c || '-' },
    { title: 'Tipo', dataIndex: 'tipo', width: 110, render: (c) => c || '-' },
    {
      title: 'Características',
      key: 'carac',
      render: (_: unknown, e) =>
        [e.procesador, e.memoria, e.almacenamiento].filter(Boolean).join(', ') || '-'
    },
    { title: 'Custodio', dataIndex: 'custodio', render: (c) => c || '-' },
    {
      title: 'Directoría',
      key: 'directoria',
      width: 140,
      render: (_: unknown, e) => [e.directoria, e.seccion].filter(Boolean).join(' / ') || '-'
    },
    {
      title: 'Situación',
      dataIndex: 'situacion',
      width: 130,
      render: (s: SituacionEquipo) => <Tag color={COLOR[s]}>{s}</Tag>
    }
  ]

  return (
    <Card title={<TituloWidget icono={<BarChartOutlined />}>Reporte de equipos</TituloWidget>}>
      {contextoAviso}
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      <Card
        type="inner"
        size="small"
        className="recuadro"
        title={<TituloWidget icono={<FilterOutlined />}>1. Qué equipos</TituloWidget>}
        extra={
          <Button size="small" onClick={() => setF(SIN_FILTROS)}>
            Quitar filtros
          </Button>
        }
      >
        <Form layout="vertical">
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item label="Situación" style={{ marginBottom: 12 }}>
                <Select
                  mode="multiple"
                  value={f.situaciones}
                  onChange={(v) => cambiar('situaciones', v)}
                  options={opciones(SITUACIONES_EQUIPO)}
                  placeholder="Elija al menos una"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Buscar" style={{ marginBottom: 12 }}>
                <Input
                  allowClear
                  value={f.texto}
                  onChange={(e) => cambiar('texto', e.target.value)}
                  placeholder="Código, serie, custodio, cédula, marca, procesador, sistema, IP…"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Reparto" style={{ marginBottom: 12 }}>
                <Select
                  mode="multiple"
                  allowClear
                  value={f.repartos}
                  onChange={(v) => cambiar('repartos', v)}
                  options={opciones(valores((e) => e.reparto))}
                  placeholder="Todos"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Directoría" style={{ marginBottom: 12 }}>
                <Select
                  mode="multiple"
                  allowClear
                  value={f.directorias}
                  onChange={(v) => cambiar('directorias', v)}
                  options={opciones(valores((e) => e.directoria))}
                  placeholder="Todas"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Tipo" style={{ marginBottom: 12 }}>
                <Select
                  mode="multiple"
                  allowClear
                  value={f.tipos}
                  onChange={(v) => cambiar('tipos', v)}
                  options={opciones([...new Set([...TIPOS_EQUIPO, ...valores((e) => e.tipo)])])}
                  placeholder="Todos"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Propiedad" style={{ marginBottom: 0 }}>
                <Select
                  allowClear
                  value={f.propiedad ?? undefined}
                  onChange={(v) => cambiar('propiedad', v ?? null)}
                  options={opciones(['INSTITUCIONAL', 'PERSONAL'])}
                  placeholder="Todas"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Conexión" style={{ marginBottom: 0 }}>
                <Select
                  allowClear
                  value={f.conexion ?? undefined}
                  onChange={(v) => cambiar('conexion', v ?? null)}
                  options={opciones(['CABLE', 'WIFI', 'SIN RED', SIN_DATO])}
                  placeholder="Todas"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Directorio Activo" style={{ marginBottom: 0 }}>
                <Select
                  allowClear
                  value={f.directorioActivo ?? undefined}
                  onChange={(v) => cambiar('directorioActivo', v ?? null)}
                  options={opciones(['AGREGADO', 'PENDIENTE', SIN_DATO])}
                  placeholder="Todos"
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      <Card
        type="inner"
        size="small"
        className="recuadro"
        title={
          <TituloWidget icono={<DatabaseOutlined />}>
            {`2. Lo que lleva el reporte (${lista.length} equipos)`}
          </TituloWidget>
        }
      >
        <div style={{ marginBottom: 12, opacity: 0.8 }}>{lineaDe(f)}</div>
        <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
          {[
            {
              titulo: 'Equipos',
              valor: lista.length,
              icono: <DatabaseOutlined />,
              color: '#1677ff'
            },
            {
              titulo: 'Asignados',
              valor: cuenta('ASIGNADO'),
              icono: <UserOutlined />,
              color: '#389e0d'
            },
            {
              titulo: 'En la bodega',
              valor: cuenta('EN BODEGA'),
              icono: <InboxOutlined />,
              color: '#0958d9'
            },
            {
              titulo: 'En reparación',
              valor: cuenta('EN REPARACIÓN'),
              icono: <ToolOutlined />,
              color: '#d46b08'
            },
            {
              titulo: 'Sin custodio',
              valor: cuenta('SIN CUSTODIO'),
              icono: <QuestionCircleOutlined />,
              color: '#d4b106'
            }
          ].map((c) => (
            <Col key={c.titulo} xs={12} md={8} xl={4} style={{ flex: '1 1 0' }}>
              <CifraWidget {...c} cargando={todos === null} />
            </Col>
          ))}
        </Row>
        <Table<Equipo>
          rowKey="id"
          size="small"
          loading={todos === null && !error}
          dataSource={lista}
          columns={columnas}
          pagination={{ pageSize: 20, showSizeChanger: false }}
          locale={{ emptyText: 'No hay equipos con esos filtros.' }}
        />
      </Card>

      <Card
        type="inner"
        size="small"
        className="recuadro"
        title={<TituloWidget icono={<FileExcelOutlined />}>3. Descargar</TituloWidget>}
      >
        <Space wrap>
          <Button
            type="primary"
            icon={<FileExcelOutlined />}
            disabled={lista.length === 0}
            loading={guardando === 'excel'}
            onClick={() => exportar('excel')}
          >
            Descargar en Excel
          </Button>
          <Button
            icon={<FilePdfOutlined />}
            disabled={lista.length === 0}
            loading={guardando === 'pdf'}
            onClick={() => exportar('pdf')}
          >
            Descargar en PDF
          </Button>
        </Space>
        <div style={{ marginTop: 8, opacity: 0.7, fontSize: 12 }}>
          El Excel lleva todos los datos de cada equipo y una hoja de resumen (por situación,
          directoría, tipo, sistema operativo, RAM, conexión y Directorio Activo). El PDF lleva las
          columnas principales y las firmas.
        </div>
      </Card>
    </Card>
  )
}

export default ReporteEquipos
