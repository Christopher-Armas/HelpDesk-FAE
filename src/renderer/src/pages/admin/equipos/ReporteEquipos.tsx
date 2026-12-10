import CampoConAyuda from '../../../components/CampoConAyuda'
import BotonConAyuda from '../../../components/BotonConAyuda'
import { useEffect, useState } from 'react'
import {
  Button,
  Alert,
  Card,
  Checkbox,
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
  InboxOutlined,
  QuestionCircleOutlined,
  ToolOutlined,
  UserOutlined
} from '@ant-design/icons'
import type { Equipo, ParqueDeReparto, SituacionEquipo } from '../../../../../shared/tipos'
import { SITUACIONES_EQUIPO } from '../../../../../shared/tipos'
import { TIPOS_EQUIPO } from '../../../../../shared/plantillaEquipos'
import TituloWidget from '../../../components/TituloWidget'
import dibujoFiltro from '../../../assets/menu/filtro-equipos.svg'
import dibujoColumnas from '../../../assets/menu/columnas.svg'
import dibujoResultado from '../../../assets/menu/resultado-reporte.svg'
import './ReporteEquipos.css'
import CifraWidget from '../../../components/CifraWidget'
import { limpiarError } from '../../../utils/formato'
import {
  ATAJOS_COLUMNAS,
  COLUMNAS_EQUIPO,
  type ClaveColumna
} from '../../../../../shared/columnasEquipo'

const GRUPOS = [...new Set(COLUMNAS_EQUIPO.map((c) => c.grupo))]

// Reporte de equipos (Control de equipos): como "Reporte
// personalizado" de tickets, pero de los equipos. Se eligen los filtros, se ve la lista con sus
// cifras y se descarga en Excel (todos los datos y una hoja de resumen) o en PDF. Solo el
// administrador.

const COLOR: Record<SituacionEquipo, string> = {
  'CON RESPONSABLE': 'green',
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
  // Nada viene marcado: vacio es todas las situaciones
  situaciones: [],
  repartos: [],
  directorias: [],
  tipos: [],
  propiedad: null,
  conexion: null,
  directorioActivo: null,
  texto: ''
}

const SIN_DATO = '(sin dato)'

// La linea que dice que lleva el reporte, en palabras
function lineaDe(f: Filtros): string {
  const partes = [
    f.situaciones.length === 0 || f.situaciones.length === SITUACIONES_EQUIPO.length
      ? 'Todas las situaciones'
      : `Situación: ${f.situaciones.join(', ')}`,
    f.repartos.length && `Reparto: ${f.repartos.join(', ')}`,
    f.directorias.length && `Directoría: ${f.directorias.join(', ')}`,
    f.tipos.length && `Tipo: ${f.tipos.join(', ')}`,
    f.propiedad && `Propiedad: ${f.propiedad}`,
    f.conexion && `Conexión: ${f.conexion}`,
    f.directorioActivo && `Dominio: ${f.directorioActivo}`,
    f.texto.trim() && `Búsqueda: ${f.texto.trim()}`
  ]
  return partes.filter(Boolean).join('. ')
}

function ReporteEquipos(): React.JSX.Element {
  const [aviso, contextoAviso] = message.useMessage()
  const [todos, setTodos] = useState<Equipo[] | null>(null)
  const [f, setF] = useState<Filtros>(SIN_FILTROS)
  const [guardando, setGuardando] = useState<'excel' | 'pdf' | null>(null)
  // Columnas del reporte (2026-11-17): por ejemplo, los de DIRACE con solo el procesador, el disco
  // y la RAM. Desde el 2026-11-30 empieza con el atajo Basico, para exportar con un clic; para
  // otra cosa se usa "Solo hardware", "Todas" o se desmarca.
  const [elegidas, setElegidas] = useState<ClaveColumna[]>(() => {
    const basico = ATAJOS_COLUMNAS.find((a) => a.nombre === 'Básico')?.claves ?? []
    return COLUMNAS_EQUIPO.map((c) => c.clave).filter((c) => basico.includes(c))
  })
  function elegirColumnas(claves: ClaveColumna[]): void {
    // En el orden de la lista, sin repetir
    setElegidas(COLUMNAS_EQUIPO.map((c) => c.clave).filter((c) => claves.includes(c)))
  }
  const sinColumnas = elegidas.length === 0
  const [error, setError] = useState('')
  // Cuantos repartos tienen su parque cargado y cuantos estan vacios (2026-12-10)
  const [parque, setParque] = useState<ParqueDeReparto[]>([])
  useEffect(() => {
    window.api
      .parqueDeRepartos()
      .then(setParque)
      .catch(() => setParque([]))
  }, [])
  const conParque = parque.filter((p) => p.equipos > 0).length

  useEffect(() => {
    window.api
      .equiposDelPanel('', null)
      .then(setTodos)
      .catch((err) => setError(`No se pudieron cargar los equipos: ${limpiarError(err)}`))
  }, [])

  // Cada filtro, por separado (para encadenarlos: las opciones de un filtro se cuentan con los
  // demas filtros puestos, asi no se arman combinaciones sin equipos; 2026-11-16)
  type Campo =
    | 'situaciones'
    | 'repartos'
    | 'directorias'
    | 'tipos'
    | 'propiedad'
    | 'conexion'
    | 'directorioActivo'
    | 'texto'
  const DATO: Record<Exclude<Campo, 'texto'>, (e: Equipo) => string> = {
    situaciones: (e) => e.situacion,
    repartos: (e) => e.reparto,
    directorias: (e) => e.directoria ?? SIN_DATO,
    tipos: (e) => e.tipo ?? SIN_DATO,
    propiedad: (e) => e.propiedad,
    conexion: (e) => e.conexion ?? SIN_DATO,
    directorioActivo: (e) => e.directorioActivo ?? SIN_DATO
  }
  const cumple = (e: Equipo, campo: Campo): boolean => {
    if (campo === 'texto') {
      const t = f.texto.trim().toUpperCase()
      return (
        !t ||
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
        ].some((x) => (x ?? '').toUpperCase().includes(t))
      )
    }
    const elegido = f[campo]
    const v = DATO[campo](e)
    return Array.isArray(elegido)
      ? !elegido.length || elegido.includes(v as never)
      : !elegido || elegido === v
  }
  const CAMPOS: Campo[] = [
    'situaciones',
    'repartos',
    'directorias',
    'tipos',
    'propiedad',
    'conexion',
    'directorioActivo',
    'texto'
  ]
  const cumpleSalvo = (e: Equipo, salvo: Campo | null): boolean =>
    CAMPOS.every((c) => c === salvo || cumple(e, c))

  const lista = (todos ?? []).filter((e) => cumpleSalvo(e, null))

  // Las opciones de un filtro: los valores que hay con los demas filtros puestos, con cuantos
  // equipos tiene cada uno ("COMGRAL (3)"). Lo ya elegido se muestra aunque quede en 0.
  const opcionesDe = (
    campo: Exclude<Campo, 'texto'>,
    fijos: string[] = []
  ): { value: string; label: string }[] => {
    const cuenta = new Map<string, number>()
    for (const e of todos ?? []) {
      if (!cumpleSalvo(e, campo)) continue
      const v = DATO[campo](e)
      cuenta.set(v, (cuenta.get(v) ?? 0) + 1)
    }
    const elegido = f[campo]
    const elegidos = Array.isArray(elegido) ? (elegido as string[]) : elegido ? [elegido] : []
    const todosLosValores = [
      ...new Set([...cuenta.keys(), ...elegidos, ...fijos.filter((x) => cuenta.has(x))])
    ]
    return todosLosValores
      .sort((a, b) => (cuenta.get(b) ?? 0) - (cuenta.get(a) ?? 0) || a.localeCompare(b))
      .map((v) => ({ value: v, label: `${v} (${cuenta.get(v) ?? 0})` }))
  }

  const cuenta = (s: SituacionEquipo): number => lista.filter((e) => e.situacion === s).length

  async function exportar(formato: 'excel' | 'pdf'): Promise<void> {
    setGuardando(formato)
    try {
      const ruta = await window.api.reporteEquipos(
        formato,
        lista.map((e) => e.id),
        lineaDe(f),
        elegidas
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

  // La vista previa con las mismas columnas que lleva el archivo
  const columnas: ColumnsType<Equipo> = COLUMNAS_EQUIPO.filter((c) =>
    elegidas.includes(c.clave)
  ).map((c) => ({
    title: c.titulo,
    key: c.clave,
    width: Math.max(90, c.ancho * 8),
    render: (_: unknown, e: Equipo) => {
      const v = c.valor(e)
      if (c.clave === 'codigoTic') return <b>{v}</b>
      if (c.clave === 'situacion') return <Tag color={COLOR[e.situacion]}>{v}</Tag>
      return v || '-'
    }
  }))

  return (
    <Card title={<TituloWidget icono={<BarChartOutlined />}>Reporte de equipos</TituloWidget>}>
      {contextoAviso}
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      <Card
        type="inner"
        size="small"
        className="recuadro reporte-paso"
        title={<TituloWidget imagen={dibujoFiltro}>1. Qué equipos</TituloWidget>}
        extra={
          <Button
            disabled={JSON.stringify(f) === JSON.stringify(SIN_FILTROS)}
            onClick={() => setF(SIN_FILTROS)}
          >
            Limpiar filtros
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
                  options={opcionesDe('situaciones')}
                  placeholder="Todas"
                  allowClear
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
              <Form.Item
                label="Reparto"
                style={{ marginBottom: 12 }}
                extra={
                  parque.length > 0
                    ? `${conParque} repartos con parque cargado, ${parque.length - conParque} vacíos`
                    : undefined
                }
              >
                <Select
                  mode="multiple"
                  allowClear
                  value={f.repartos}
                  onChange={(v) => cambiar('repartos', v)}
                  options={opcionesDe('repartos')}
                  placeholder="Todos los repartos"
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
                  options={opcionesDe('directorias')}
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
                  options={opcionesDe('tipos', TIPOS_EQUIPO)}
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
                  options={opcionesDe('propiedad')}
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
                  options={opcionesDe('conexion')}
                  placeholder="Todas"
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <CampoConAyuda
                ayuda="Filtra según la incorporación registrada al dominio institucional (Directorio Activo)."
                label="Dominio"
                style={{ marginBottom: 0 }}
              >
                <Select
                  allowClear
                  value={f.directorioActivo ?? undefined}
                  onChange={(v) => cambiar('directorioActivo', v ?? null)}
                  options={opcionesDe('directorioActivo')}
                  placeholder="Todos"
                />
              </CampoConAyuda>
            </Col>
          </Row>
        </Form>
      </Card>

      <Card
        type="inner"
        size="small"
        className="recuadro reporte-paso"
        title={<TituloWidget imagen={dibujoColumnas}>2. Qué columnas</TituloWidget>}
        extra={
          <Space size={4} wrap>
            {ATAJOS_COLUMNAS.map((a) => (
              <Button key={a.nombre} size="small" onClick={() => elegirColumnas(a.claves)}>
                {a.nombre}
              </Button>
            ))}
          </Space>
        }
      >
        <Row gutter={[16, 8]}>
          {GRUPOS.map((g) => (
            <Col key={g} xs={24} sm={12} lg={8} xl={Math.floor(24 / GRUPOS.length)}>
              <div className="grupo-columnas">{g}</div>
              <Checkbox.Group
                className="casillas-columnas"
                value={elegidas}
                onChange={(v) =>
                  elegirColumnas([
                    ...elegidas.filter(
                      (c) => COLUMNAS_EQUIPO.find((x) => x.clave === c)?.grupo !== g
                    ),
                    ...(v as ClaveColumna[])
                  ])
                }
                options={COLUMNAS_EQUIPO.filter((c) => c.grupo === g).map((c) => ({
                  value: c.clave,
                  label: c.titulo
                }))}
              />
            </Col>
          ))}
        </Row>
      </Card>

      <Card
        type="inner"
        size="small"
        className="recuadro reporte-paso"
        title={
          <TituloWidget
            imagen={dibujoResultado}
            ayuda="El Excel y el PDF llevan las columnas elegidas. El Excel trae además una hoja de resumen que cuenta los equipos por cada columna elegida que se puede contar (por ejemplo, cuántos tienen 4 GB u 8 GB de RAM). El PDF lleva las firmas."
          >
            {`3. Lo que lleva el reporte (${lista.length} equipos, ${elegidas.length} columnas)`}
          </TituloWidget>
        }
        // Exportar arriba, en la cabecera de los resultados (especificacion UX, 2026-11-30): sin
        // barra fija abajo que tape la tabla
        extra={
          <Space wrap>
            <BotonConAyuda
              ayuda={
                'Guarda los equipos del resultado en un archivo de Excel, con las columnas que eligió y una hoja de resumen.'
              }
              type="primary"
              icon={<FileExcelOutlined />}
              disabled={lista.length === 0 || sinColumnas}
              loading={guardando === 'excel'}
              onClick={() => exportar('excel')}
            >
              Exportar Excel
            </BotonConAyuda>
            <BotonConAyuda
              ayuda={
                'Guarda un documento PDF de los equipos y columnas elegidos, con espacio para las firmas.'
              }
              icon={<FilePdfOutlined />}
              disabled={lista.length === 0 || sinColumnas}
              loading={guardando === 'pdf'}
              onClick={() => exportar('pdf')}
            >
              Exportar PDF
            </BotonConAyuda>
          </Space>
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
              titulo: 'Con responsable',
              valor: cuenta('CON RESPONSABLE'),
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
            <Col key={c.titulo} flex="1 1 180px">
              <CifraWidget {...c} cargando={todos === null} />
            </Col>
          ))}
        </Row>
        <Table<Equipo>
          rowKey="id"
          size="small"
          loading={todos === null && !error}
          dataSource={sinColumnas ? [] : lista}
          columns={columnas}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 20, showSizeChanger: false }}
          locale={{
            emptyText: sinColumnas
              ? 'Marque las columnas que quiere en el reporte.'
              : 'No hay equipos con esos filtros.'
          }}
        />
      </Card>
    </Card>
  )
}

export default ReporteEquipos
