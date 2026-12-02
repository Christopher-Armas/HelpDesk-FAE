import AyudaControl from '../../../components/AyudaControl'
import BotonConAyuda from '../../../components/BotonConAyuda'
import CampoConAyuda from '../../../components/CampoConAyuda'
import EtiquetaConAyuda from '../../../components/EtiquetaConAyuda'
import { useEffect, useState } from 'react'
import {
  ApartmentOutlined,
  BarcodeOutlined,
  CheckOutlined,
  FileExcelOutlined,
  PlusCircleOutlined,
  QuestionCircleOutlined,
  SyncOutlined,
  UploadOutlined,
  UserDeleteOutlined,
  WarningOutlined
} from '@ant-design/icons'
import {
  Button,
  Alert,
  App,
  Card,
  Checkbox,
  Col,
  Descriptions,
  Form,
  Input,
  Result,
  Row,
  Select,
  Space,
  Steps,
  Table,
  Tabs,
  Tag,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useNavigate } from 'react-router'
import {
  DATOS_EQUIPO,
  problemaDeMapeo,
  type DatoEquipo,
  type MapeoInventario
} from '../../../../../shared/inventario'
import type {
  ArchivoInventario,
  CambioInventario,
  CargaInventarioPreparada,
  ErrorInventario,
  ItemEscalafon,
  VistaPreviaInventario
} from '../../../../../shared/tipos'
import { limpiarError } from '../../../utils/formato'
import TituloWidget from '../../../components/TituloWidget'
import CifraWidget from '../../../components/CifraWidget'

// Cargar inventario (Control de equipos, migraciones 033 y 035). Desde la 035 sirve con cualquier
// Excel o CSV (OCS Inventory, la matriz del COSIBER, la de activos de informacion o una hecha a mano):
// 1. Se elige el reparto y el archivo.
// 2. Se relaciona cada columna del archivo con su dato. La app lo sugiere: con un formato guardado
//    que encaje con los titulos, o por los titulos conocidos. Lo que no se relaciona se guarda como
//    "otros datos". La relacion se puede guardar como formato para la proxima vez.
// 3. Se ve el resumen; no se cambia nada hasta pulsar "Aplicar".
// Los responsables se toman de la columna de la cedula (el TAG de OCS) o se buscan en el escalafon
// por su nombre; los que no se encuentran quedan en "Equipos sin responsable".

const COLOR_ACCION: Record<CambioInventario['accion'], string> = {
  NUEVO: 'green',
  ACTUALIZADO: 'blue',
  'SIN CAMBIOS': 'default'
}

// Valor del selector para una columna que no va a ningun dato
const NO_USAR = ''

function Cifras({ v }: { v: VistaPreviaInventario }): React.JSX.Element {
  return (
    // Cada cifra como un widget, con su icono y color
    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
      {[
        {
          titulo: 'Equipos en el archivo',
          valor: v.filasValidas,
          icono: <FileExcelOutlined />,
          color: '#1677ff'
        },
        {
          titulo: 'Equipos nuevos',
          valor: v.nuevos,
          icono: <PlusCircleOutlined />,
          color: '#389e0d'
        },
        {
          titulo: 'Equipos que cambian',
          valor: v.actualizados,
          icono: <SyncOutlined />,
          color: '#1677ff'
        },
        {
          titulo: 'Equipos sin cambios',
          valor: v.sinCambios,
          icono: <CheckOutlined />,
          color: '#8c8c8c'
        },
        {
          titulo: 'Equipos sin responsable',
          valor: v.sinResponsable,
          icono: <UserDeleteOutlined />,
          color: '#d46b08'
        },
        {
          titulo: 'Equipos sin número de serie',
          valor: v.sinSerie,
          icono: <BarcodeOutlined />,
          color: '#d46b08'
        },
        {
          titulo: 'Equipos con directoría',
          valor: v.conDirectoria,
          icono: <ApartmentOutlined />,
          color: '#08979c'
        },
        {
          titulo: 'Equipos del reparto que no vienen en el archivo',
          valor: v.noAparecen,
          icono: <QuestionCircleOutlined />,
          color: '#d46b08'
        },
        {
          titulo: 'Filas con error',
          valor: v.filasConError,
          icono: <WarningOutlined />,
          color: '#cf1322',
          destacar: true
        }
      ].map((c) => (
        <Col key={c.titulo} xs={12} md={8} xl={6}>
          <CifraWidget {...c} />
        </Col>
      ))}
    </Row>
  )
}

// Paso 2: relacionar cada columna del archivo con su dato
function RelacionarColumnas({
  archivo,
  mapeo,
  setMapeo
}: {
  archivo: ArchivoInventario
  mapeo: MapeoInventario
  setMapeo: (m: MapeoInventario) => void
}): React.JSX.Element {
  const datoDeColumna = (i: number): DatoEquipo | undefined =>
    (Object.entries(mapeo) as [DatoEquipo, number][]).find(([, c]) => c === i)?.[0]

  // Elegir un dato para una columna se lo quita a la columna que lo tenia
  function elegir(columna: number, dato: string): void {
    const nuevo: MapeoInventario = {}
    for (const [d, c] of Object.entries(mapeo) as [DatoEquipo, number][]) {
      if (c !== columna && d !== dato) nuevo[d] = c
    }
    if (dato !== NO_USAR) nuevo[dato as DatoEquipo] = columna
    setMapeo(nuevo)
  }

  const filas = archivo.titulos.map((titulo, i) => ({
    i,
    titulo,
    ejemplos: archivo.ejemplos[i] ?? []
  }))

  const columnas: ColumnsType<(typeof filas)[number]> = [
    { title: 'Columna del archivo', dataIndex: 'titulo', width: 240, render: (t) => <b>{t}</b> },
    {
      title: 'Ejemplos',
      dataIndex: 'ejemplos',
      ellipsis: true,
      render: (e: string[]) =>
        e.length > 0 ? (
          <Typography.Text type="secondary">{e.join(' · ')}</Typography.Text>
        ) : (
          <Typography.Text type="secondary" italic>
            vacía
          </Typography.Text>
        )
    },
    {
      title: 'Es el dato',
      key: 'dato',
      width: 280,
      render: (_: unknown, f) => (
        <Select
          style={{ width: '100%' }}
          value={datoDeColumna(f.i) ?? NO_USAR}
          onChange={(v) => elegir(f.i, v)}
          options={[
            { value: NO_USAR, label: 'No es ninguno (va a otros datos)' },
            ...DATOS_EQUIPO.map((d) => ({ value: d.dato, label: d.etiqueta }))
          ]}
        />
      )
    }
  ]

  return (
    <Table
      rowKey="i"
      size="small"
      dataSource={filas}
      columns={columnas}
      pagination={false}
      scroll={{ y: 420 }}
    />
  )
}

function CargarInventario(): React.JSX.Element {
  const { modal, message } = App.useApp()
  const navegar = useNavigate()
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [repartoId, setRepartoId] = useState<number | undefined>()
  const [archivo, setArchivo] = useState<ArchivoInventario | null>(null)
  const [mapeo, setMapeo] = useState<MapeoInventario>({})
  const [guardarFormato, setGuardarFormato] = useState(false)
  const [nombreFormato, setNombreFormato] = useState('')
  const [preparada, setPreparada] = useState<CargaInventarioPreparada | null>(null)
  const [aplicada, setAplicada] = useState<VistaPreviaInventario | null>(null)
  const [ocupado, setOcupado] = useState<'leyendo' | 'revisando' | 'aplicando' | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api
      .listarRepartos()
      .then(setRepartos)
      .catch((err) => setError(`No se pudo cargar la lista de repartos: ${limpiarError(err)}`))
  }, [])

  const paso = preparada ? 2 : archivo ? 1 : 0
  const problema = archivo ? problemaDeMapeo(mapeo, archivo.titulos.length) : null

  async function elegirArchivo(): Promise<void> {
    setOcupado('leyendo')
    setError('')
    setAplicada(null)
    try {
      const leido = await window.api.abrirInventario()
      if (!leido) return
      setArchivo(leido)
      setMapeo(leido.mapeo as MapeoInventario)
      // Un archivo nuevo se ofrece guardar como formato; uno que ya encajo con un formato, no
      setGuardarFormato(leido.formato === null)
      setNombreFormato(leido.formato ?? leido.archivo.replace(/\.[^.]+$/, ''))
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setOcupado(null)
    }
  }

  async function revisar(): Promise<void> {
    if (!repartoId || problema) return
    setOcupado('revisando')
    setError('')
    try {
      setPreparada(
        await window.api.prepararInventario(
          repartoId,
          mapeo,
          guardarFormato && nombreFormato.trim() ? nombreFormato.trim() : null
        )
      )
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setOcupado(null)
    }
  }

  async function volverAColumnas(): Promise<void> {
    if (preparada) await window.api.descartarInventario(preparada.vistaPrevia.carga).catch(() => {})
    setPreparada(null)
  }

  async function empezarDeNuevo(): Promise<void> {
    await volverAColumnas()
    setArchivo(null)
    setMapeo({})
  }

  function aplicar(): void {
    if (!preparada) return
    const v = preparada.vistaPrevia
    modal.confirm({
      title: `¿Aplicar el inventario a ${preparada.reparto}?`,
      content: `Se agregan ${v.nuevos} equipos nuevos y se actualizan ${v.actualizados}. Lo que el archivo no trae no se borra, y los ${v.noAparecen} equipos del reparto que no vienen en el archivo no se tocan.`,
      okText: 'Sí, aplicar',
      cancelText: 'Volver',
      onOk: async () => {
        setOcupado('aplicando')
        try {
          setAplicada(await window.api.aplicarInventario(v.carga))
          setPreparada(null)
          setArchivo(null)
          message.success('Inventario aplicado')
        } catch (err) {
          setError(limpiarError(err))
        } finally {
          setOcupado(null)
        }
      }
    })
  }

  const columnasCambios: ColumnsType<CambioInventario> = [
    { title: 'Fila', dataIndex: 'fila', width: 70 },
    { title: 'Equipo', dataIndex: 'equipo', width: 220 },
    {
      title: 'Qué pasa',
      dataIndex: 'accion',
      width: 130,
      filters: (['NUEVO', 'ACTUALIZADO', 'SIN CAMBIOS'] as const).map((a) => ({
        text: a,
        value: a
      })),
      onFilter: (valor, c) => c.accion === valor,
      render: (a: CambioInventario['accion']) => <Tag color={COLOR_ACCION[a]}>{a}</Tag>
    },
    {
      title: 'Responsable',
      key: 'responsable',
      filters: [
        { text: 'Encontrado en el escalafón', value: 'si' },
        { text: 'Sin responsable', value: 'no' }
      ],
      onFilter: (valor, c) => (valor === 'si') === (c.responsableCedula !== null),
      render: (_: unknown, c) => (
        <>
          {c.responsableTexto ?? ''}{' '}
          {c.responsableCedula ? (
            <Tag color="green">C.I. {c.responsableCedula}</Tag>
          ) : (
            <Tag color="gold">Sin responsable</Tag>
          )}
        </>
      )
    },
    { title: 'Qué cambia', dataIndex: 'detalle', render: (d: string | null) => d ?? '-' }
  ]

  const columnasErrores: ColumnsType<ErrorInventario> = [
    { title: 'Fila', dataIndex: 'fila', width: 80 },
    { title: 'Equipo', dataIndex: 'equipo', width: 220, render: (c: string) => c || '-' },
    { title: 'Motivo', dataIndex: 'motivo' }
  ]

  const nombreReparto = repartos.find((r) => r.id === repartoId)?.nombre

  return (
    <Card
      title={<TituloWidget icono={<UploadOutlined />}>Cargar inventario</TituloWidget>}
      extra={
        preparada ? (
          <Space>
            <Button onClick={volverAColumnas} disabled={ocupado !== null}>
              Volver a las columnas
            </Button>
            <BotonConAyuda
              ayuda="Aplica al inventario los cambios de la revisión. Compruebe primero los equipos y responsables propuestos."
              type="primary"
              onClick={aplicar}
              loading={ocupado === 'aplicando'}
            >
              Aplicar
            </BotonConAyuda>
          </Space>
        ) : (
          archivo && (
            <Space>
              <Button onClick={empezarDeNuevo} disabled={ocupado !== null}>
                Elegir otro archivo
              </Button>
              <BotonConAyuda
                ayuda="Revisa el archivo y muestra los cambios propuestos antes de modificar el inventario."
                type="primary"
                onClick={revisar}
                disabled={!repartoId || problema !== null}
                loading={ocupado === 'revisando'}
              >
                Revisar
              </BotonConAyuda>
            </Space>
          )
        )
      }
    >
      <Steps
        size="small"
        current={paso}
        style={{ marginBottom: 20 }}
        items={[{ title: 'Archivo' }, { title: 'Columnas' }, { title: 'Revisar y aplicar' }]}
      />
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      {aplicada && (
        <Result
          status="success"
          title="Inventario aplicado"
          subTitle={`${aplicada.nuevos} equipos nuevos y ${aplicada.actualizados} actualizados. ${aplicada.sinResponsable} quedaron sin responsable.`}
          extra={
            aplicada.sinResponsable > 0 && (
              <Button type="primary" onClick={() => navegar('/equipos-sin-responsable')}>
                Asignar responsables
              </Button>
            )
          }
        />
      )}

      {paso === 0 && !aplicada && (
        <>
          <Typography.Paragraph>
            Elija el reparto de los equipos y después el Excel (.xlsx) o CSV. Sirve cualquier
            formato: lo que exporta OCS Inventory, la matriz de activos o una hecha a mano. En el
            paso siguiente se indica qué es cada columna.{' '}
            <b>No se cambia nada hasta que presione &quot;Aplicar&quot;</b>.
          </Typography.Paragraph>
          <Form layout="vertical" style={{ maxWidth: 420 }}>
            <CampoConAyuda
              ayuda="Elija a qué reparto pertenecen los equipos del archivo antes de revisar o aplicar su carga."
              label="Reparto de los equipos"
              required
            >
              <Select
                showSearch
                value={repartoId}
                onChange={setRepartoId}
                optionFilterProp="label"
                placeholder="Elija el reparto"
                options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
              />
            </CampoConAyuda>
          </Form>
          <Button
            type="primary"
            disabled={!repartoId}
            loading={ocupado === 'leyendo'}
            onClick={elegirArchivo}
          >
            Elegir el Excel o CSV…
          </Button>
        </>
      )}

      {paso === 1 && archivo && (
        <>
          <Descriptions size="small" column={3} style={{ marginBottom: 12 }}>
            <Descriptions.Item label="Archivo">{archivo.archivo}</Descriptions.Item>
            <Descriptions.Item label="Filas">{archivo.filas}</Descriptions.Item>
            <Descriptions.Item label="Reparto">{nombreReparto}</Descriptions.Item>
          </Descriptions>
          {problema ? (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 12 }}
              title={problema}
              description="Para reconocer los equipos debe relacionar al menos una columna de código, serie, MAC, nombre o IP."
            />
          ) : (
            <Typography.Paragraph type="secondary">
              <EtiquetaConAyuda ayuda="Revise a qué dato corresponde cada columna. Para reconocer equipos use código, serie, MAC, nombre o IP. La cédula del responsable permite vincularlo con el escalafón.">
                {archivo.formato ? `Formato usado: ${archivo.formato}` : 'Columnas del archivo'}
              </EtiquetaConAyuda>
            </Typography.Paragraph>
          )}
          <RelacionarColumnas archivo={archivo} mapeo={mapeo} setMapeo={setMapeo} />
          <Space style={{ marginTop: 12 }} wrap>
            <AyudaControl ayuda="Marca si desea conservar esta relación de columnas para reutilizarla con archivos del mismo formato.">
              <Checkbox
                checked={guardarFormato}
                onChange={(e) => setGuardarFormato(e.target.checked)}
              >
                Guardar esta relación como formato:
              </Checkbox>
            </AyudaControl>

            <Input
              style={{ width: 280 }}
              maxLength={80}
              disabled={!guardarFormato}
              value={nombreFormato}
              onChange={(e) => setNombreFormato(e.target.value)}
              placeholder="Por ejemplo: OCS Comando General"
            />
          </Space>
        </>
      )}

      {preparada && (
        <>
          <Descriptions size="small" column={3} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Archivo">{preparada.archivo}</Descriptions.Item>
            <Descriptions.Item label="Reparto">{preparada.reparto}</Descriptions.Item>
            {preparada.formatoGuardado && (
              <Descriptions.Item label="Formato guardado">
                {preparada.formatoGuardado}
              </Descriptions.Item>
            )}
          </Descriptions>
          <Cifras v={preparada.vistaPrevia} />
          {preparada.vistaPrevia.completanDirectoria > 0 && (
            <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
              {`A ${preparada.vistaPrevia.completanDirectoria} personas del escalafón que no tenían directoría se les pondrá la de su equipo (y la sección, si se reconoce). Las que ya tienen directoría no cambian.`}
            </Typography.Paragraph>
          )}
          {preparada.vistaPrevia.sinResponsable > 0 && (
            <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
              {`${preparada.vistaPrevia.sinResponsable} equipos no tienen un responsable que se encuentre en el escalafón (no está o coincide con varias personas). Después de aplicar, asígnelos en "Equipos sin responsable".`}
            </Typography.Paragraph>
          )}
          <Tabs
            items={[
              {
                key: 'cambios',
                label: `Equipos (${preparada.cambios.length})`,
                children: (
                  <Table<CambioInventario>
                    rowKey="fila"
                    size="small"
                    dataSource={preparada.cambios}
                    columns={columnasCambios}
                    pagination={{ pageSize: 50, showSizeChanger: false }}
                  />
                )
              },
              {
                key: 'errores',
                label: `Filas con error (${preparada.vistaPrevia.filasConError})`,
                children: (
                  <>
                    {preparada.vistaPrevia.filasConError > preparada.totalErrores && (
                      <Typography.Paragraph type="secondary">
                        {preparada.vistaPrevia.filasConError - preparada.totalErrores} filas más
                        resultaron ser un equipo que ya estaba en otra fila del archivo.
                      </Typography.Paragraph>
                    )}
                    <Table<ErrorInventario>
                      rowKey={(e) => `${e.fila}`}
                      size="small"
                      dataSource={preparada.errores}
                      columns={columnasErrores}
                      pagination={{ pageSize: 50, showSizeChanger: false }}
                      locale={{ emptyText: 'Ninguna: todas las filas están bien.' }}
                    />
                  </>
                )
              }
            ]}
          />
        </>
      )}
    </Card>
  )
}

export default CargarInventario
