import AyudaControl from '../../../components/AyudaControl'
import BotonConAyuda from '../../../components/BotonConAyuda'
import CampoConAyuda from '../../../components/CampoConAyuda'
import EtiquetaConAyuda from '../../../components/EtiquetaConAyuda'
import { useCallback, useEffect, useState } from 'react'
import {
  ApartmentOutlined,
  BankOutlined,
  BarcodeOutlined,
  CheckOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  PlusCircleOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
  StopOutlined,
  SyncOutlined,
  UploadOutlined,
  UserDeleteOutlined,
  UserSwitchOutlined,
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
  Modal,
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
  DirectoriaDeUnidad,
  ErrorInventario,
  ItemEscalafon,
  ParqueDeReparto,
  VistaPreviaInventario
} from '../../../../../shared/tipos'
import { limpiarError } from '../../../utils/formato'
import CargasAnteriores from './CargasAnteriores'
import RevisionCarga from './RevisionCarga'
import { avisoGuardado } from '../../../utils/avisoGuardado'
import TituloWidget from '../../../components/TituloWidget'
import CifraWidget from '../../../components/CifraWidget'

// Cargar parque informatico (Administracion; migraciones 033, 035 y 071). Desde la 035 sirve con cualquier
// Excel o CSV (OCS Inventory, la matriz del COSIBER, la de activos de informacion o una hecha a mano):
// 1. Se elige el reparto y el archivo.
// 2. Se relaciona cada columna del archivo con su dato. La app lo sugiere: con un formato guardado
//    que encaje con los titulos, o por los titulos conocidos. Lo que no se relaciona se guarda como
//    "otros datos". La relacion se puede guardar como formato para la proxima vez.
// 3. Se ve el resumen; no se cambia nada hasta pulsar "Aplicar".
// Los responsables se toman de la columna de la cedula (el TAG de OCS) o se buscan en el escalafon
// por su nombre; los que no se encuentran quedan en "Equipos sin responsable".
// Desde la 071 se carga el parque de cualquier reparto (se puede crear aqui). El custodio que un equipo
// ya tiene no cambia, uno dado de baja no se toca y uno de otro reparto solo se mueve si se marca.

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
          titulo: 'No vienen en el archivo (se conservan)',
          valor: v.noAparecen,
          icono: <QuestionCircleOutlined />,
          color: '#d46b08'
        },
        {
          titulo: 'Están en otro reparto',
          valor: v.deOtroReparto,
          icono: <BankOutlined />,
          color: '#d46b08'
        },
        {
          titulo: 'Con otro custodio (se conserva)',
          valor: v.custodioDistinto,
          icono: <UserSwitchOutlined />,
          color: '#d46b08'
        },
        {
          titulo: 'Dados de baja (no se cambian)',
          valor: v.deBaja,
          icono: <StopOutlined />,
          color: '#8c8c8c'
        },
        {
          titulo: 'Filas con error o repetidas',
          valor: v.filasConError,
          icono: <WarningOutlined />,
          color: '#cf1322',
          destacar: true
        }
      ].map((c) => (
        <Col key={c.titulo} flex="1 1 220px">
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
  // Cuantos equipos tiene ya cada reparto: la lista separa los cargados de los vacios (2026-12-10)
  const [parque, setParque] = useState<ParqueDeReparto[]>([])
  const [repartoId, setRepartoId] = useState<number | undefined>()
  const [archivo, setArchivo] = useState<ArchivoInventario | null>(null)
  const [mapeo, setMapeo] = useState<MapeoInventario>({})
  const [guardarFormato, setGuardarFormato] = useState(false)
  const [nombreFormato, setNombreFormato] = useState('')
  const [preparada, setPreparada] = useState<CargaInventarioPreparada | null>(null)
  const [aplicada, setAplicada] = useState<VistaPreviaInventario | null>(null)
  const [ocupado, setOcupado] = useState<
    'plantilla' | 'leyendo' | 'revisando' | 'aplicando' | null
  >(null)
  const [error, setError] = useState('')
  // Pasar a este reparto los equipos que estan en otro (071)
  const [mover, setMover] = useState(false)
  // Crear un reparto: null, la ventana esta cerrada
  const [nuevoReparto, setNuevoReparto] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)
  // Las directorias decididas para las unidades del archivo y si estan bien escritas (085)
  const [directorias, setDirectorias] = useState<{ lista: DirectoriaDeUnidad[]; listas: boolean }>({
    lista: [],
    listas: true
  })
  const alCambiarDirectorias = useCallback(
    (lista: DirectoriaDeUnidad[], listas: boolean) => setDirectorias({ lista, listas }),
    []
  )

  useEffect(() => {
    window.api
      .listarRepartos()
      .then(setRepartos)
      .catch((err) => setError(`No se pudo cargar la lista de repartos: ${limpiarError(err)}`))
    window.api
      .parqueDeRepartos()
      .then(setParque)
      .catch(() => setParque([]))
  }, [aplicada])
  const equiposDe = new Map(parque.map((p) => [p.id, p.equipos]))
  const cargados = repartos.filter((r) => (equiposDe.get(r.id) ?? 0) > 0)
  const vacios = repartos.filter((r) => (equiposDe.get(r.id) ?? 0) === 0)
  const opcionesReparto = [
    {
      label: `Con parque cargado (${cargados.length})`,
      options: cargados.map((r) => ({
        value: r.id,
        label: `${r.nombre} · ${equiposDe.get(r.id)} equipos`
      }))
    },
    {
      label: `Sin parque, vacíos (${vacios.length})`,
      options: vacios.map((r) => ({ value: r.id, label: `${r.nombre} · vacío` }))
    }
  ]

  const paso = preparada ? 2 : archivo ? 1 : 0
  const problema = archivo ? problemaDeMapeo(mapeo, archivo.titulos.length) : null

  async function crearReparto(): Promise<void> {
    if (!nuevoReparto?.trim() || creando) return
    setCreando(true)
    try {
      const r = await window.api.crearReparto(nuevoReparto)
      const yaEstaba = repartos.some((x) => x.id === r.id)
      setRepartos(await window.api.listarRepartos())
      setRepartoId(r.id)
      setNuevoReparto(null)
      message.success(yaEstaba ? `${r.nombre} ya existía: quedó elegido.` : `${r.nombre} creado.`)
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setCreando(false)
    }
  }

  async function descargarPlantilla(): Promise<void> {
    setOcupado('plantilla')
    setError('')
    try {
      const ruta = await window.api.plantillaInventario()
      if (ruta) avisoGuardado(message, 'Plantilla', ruta)
    } catch (err) {
      setError(`No se pudo guardar la plantilla: ${limpiarError(err)}`)
    } finally {
      setOcupado(null)
    }
  }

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
    setMover(false)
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
      content: `Se agregan ${v.nuevos} equipos nuevos y se actualizan ${v.actualizados}. ${
        directorias.lista.some((d) => d.nombre)
          ? `Se crean ${new Set(directorias.lista.flatMap((d) => (d.nombre ? [d.nombre] : []))).size} directorías propias de ${preparada.reparto}. `
          : ''
      }${
        v.deOtroReparto === 0
          ? ''
          : mover
            ? `Los equipos que están en otro reparto (${v.deOtroReparto}) pasan a ${preparada.reparto}. `
            : `Los equipos que están en otro reparto (${v.deOtroReparto}) siguen donde están. `
      }Lo que el archivo no trae no se borra, y los ${v.noAparecen} equipos del reparto que no vienen en el archivo no se tocan.`,
      okText: 'Sí, aplicar',
      cancelText: 'Volver',
      onOk: async () => {
        setOcupado('aplicando')
        try {
          setAplicada(await window.api.aplicarInventario(v.carga, mover, directorias.lista))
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
    { title: 'Qué cambia', dataIndex: 'detalle', render: (d: string | null) => d ?? '-' },
    {
      title: 'Revisar',
      key: 'revisar',
      width: 260,
      filters: [
        { text: 'Está en otro reparto', value: 'reparto' },
        { text: 'Tiene otro custodio', value: 'custodio' },
        { text: 'Dado de baja', value: 'baja' }
      ],
      onFilter: (valor, c) =>
        valor === 'reparto'
          ? c.otroReparto !== null
          : valor === 'custodio'
            ? c.custodioDistinto !== null
            : c.deBaja,
      render: (_: unknown, c) => (
        <>
          {c.otroReparto && <div>Está en {c.otroReparto}</div>}
          {c.custodioDistinto && <div>El archivo dice {c.custodioDistinto}</div>}
          {c.deBaja && <div>Dado de baja</div>}
          {!c.otroReparto && !c.custodioDistinto && !c.deBaja && '-'}
        </>
      )
    }
  ]

  const columnasErrores: ColumnsType<ErrorInventario> = [
    { title: 'Fila', dataIndex: 'fila', width: 80 },
    { title: 'Equipo', dataIndex: 'equipo', width: 220, render: (c: string) => c || '-' },
    { title: 'Motivo', dataIndex: 'motivo' }
  ]

  const nombreReparto = repartos.find((r) => r.id === repartoId)?.nombre

  return (
    <Card
      title={<TituloWidget icono={<UploadOutlined />}>Cargar parque informático</TituloWidget>}
      extra={
        preparada ? (
          <Space>
            <Button onClick={empezarDeNuevo} disabled={ocupado !== null}>
              Descartar
            </Button>
            <Button onClick={volverAColumnas} disabled={ocupado !== null}>
              Volver a las columnas
            </Button>
            <BotonConAyuda
              ayuda="Aplica al inventario los cambios de la revisión. Compruebe primero los equipos y responsables propuestos."
              type="primary"
              disabled={!directorias.listas}
              onClick={aplicar}
              loading={ocupado === 'aplicando'}
            >
              Confirmar y aplicar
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
            formato: lo que exporta OCS Inventory, la matriz de activos o una hecha a mano. Si no
            tiene ninguno, descargue la plantilla, llénela y elíjala aquí. En el paso siguiente se
            indica qué es cada columna.{' '}
            <b>No se cambia nada hasta que presione &quot;Confirmar y aplicar&quot;</b>.
          </Typography.Paragraph>
          <Form layout="vertical" style={{ maxWidth: 420 }}>
            <CampoConAyuda
              ayuda="Elija a qué reparto pertenecen los equipos del archivo antes de revisar o aplicar su carga."
              label="Reparto de los equipos"
              required
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <Select
                  showSearch
                  style={{ flex: 1 }}
                  value={repartoId}
                  onChange={setRepartoId}
                  optionFilterProp="label"
                  placeholder="Elija el reparto"
                  options={opcionesReparto}
                />
                <BotonConAyuda
                  ayuda="Agrega un reparto que todavía no está en la lista y lo deja elegido."
                  icon={<PlusOutlined />}
                  onClick={() => setNuevoReparto('')}
                >
                  Nuevo reparto
                </BotonConAyuda>
              </div>
            </CampoConAyuda>
          </Form>
          <Space wrap>
            <Button
              type="primary"
              disabled={!repartoId || ocupado === 'plantilla'}
              loading={ocupado === 'leyendo'}
              onClick={elegirArchivo}
            >
              Elegir el Excel o CSV…
            </Button>
            <BotonConAyuda
              ayuda="Guarda un Excel vacío con las columnas, las listas para elegir y las instrucciones. Al cargarlo lleno, sus columnas se reconocen solas."
              icon={<DownloadOutlined />}
              disabled={ocupado === 'leyendo'}
              loading={ocupado === 'plantilla'}
              onClick={descargarPlantilla}
            >
              Descargar plantilla
            </BotonConAyuda>
          </Space>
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
          <RevisionCarga
            key={preparada.vistaPrevia.carga}
            carga={preparada.vistaPrevia.carga}
            alCambiar={alCambiarDirectorias}
          />
          {preparada.vistaPrevia.deOtroReparto > 0 && (
            <div style={{ marginBottom: 16 }}>
              <AyudaControl ayuda="Si no lo marca, se actualizan los datos de esos equipos pero siguen en el reparto donde están.">
                <Checkbox checked={mover} onChange={(e) => setMover(e.target.checked)}>
                  {`Pasar a ${preparada.reparto} los equipos que están en otro reparto (${preparada.vistaPrevia.deOtroReparto})`}
                </Checkbox>
              </AyudaControl>
            </div>
          )}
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

      {paso === 0 && <CargasAnteriores key={aplicada ? 'aplicada' : 'inicio'} />}

      <Modal
        open={nuevoReparto !== null}
        title="Nuevo reparto"
        okText="Crear"
        cancelText="Cancelar"
        confirmLoading={creando}
        okButtonProps={{ disabled: !nuevoReparto?.trim() }}
        onOk={crearReparto}
        onCancel={() => setNuevoReparto(null)}
      >
        <Form layout="vertical">
          <Form.Item
            label="Siglas del reparto"
            extra="Escríbalas igual que en el escalafón: salen en el número de los tickets."
          >
            <Input
              autoFocus
              maxLength={150}
              value={nuevoReparto ?? ''}
              onChange={(e) => setNuevoReparto(e.target.value.toUpperCase())}
              onPressEnter={crearReparto}
            />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}

export default CargarInventario
