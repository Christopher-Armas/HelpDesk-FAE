import BotonConAyuda from '../../../../components/BotonConAyuda'
import PanelLateral from '../../../../components/PanelLateral'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  Button,
  Alert,
  App as AntApp,
  Card,
  Col,
  Descriptions,
  Empty,
  Input,
  Row,
  Segmented,
  Space,
  Table,
  Tag,
  Timeline,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  DatabaseOutlined,
  DeleteOutlined,
  DesktopOutlined,
  EditOutlined,
  FileExcelOutlined,
  FileTextOutlined,
  FilterOutlined,
  InboxOutlined,
  PlusOutlined,
  PrinterOutlined,
  QuestionCircleOutlined,
  SwapOutlined,
  ToolOutlined,
  UserOutlined,
  CheckOutlined
} from '@ant-design/icons'
import type {
  Equipo,
  MovimientoEquipo as Movimiento,
  ResumenEquipos,
  SituacionEquipo,
  TipoMovimiento
} from '../../../../../../shared/tipos'
import { nombreDeEquipo, ubicacionDeEquipo } from '../../../../../../shared/inventario'
import CifraWidget from '../../../../components/CifraWidget'
import TituloWidget from '../../../../components/TituloWidget'
import BotonOpcion from '../../../../components/BotonOpcion'
import { fechaHora, limpiarError } from '../../../../utils/formato'
import { useSesion } from '../../../../utils/sesion'
import { avisoGuardado } from '../../../../utils/avisoGuardado'
import FormularioEquipo from './FormularioEquipo'
import MovimientoEquipo from './MovimientoEquipo'
import ResumenParque from './ResumenParque'
import DetalleComponente from './DetalleComponente'
import type { FiltroComponente, PaginaParque } from '../../../../../../shared/parqueInformatico'
import BotonVolver from '../../../../components/BotonVolver'

// Panel de equipos (migraciones 041 y 042). Reemplaza depender
// del escalafon y de los Excel de cada reparto: aqui se ingresa un equipo con un formulario corto y
// se lo mueve (cambiar de custodio, a la bodega, a reparacion, de baja) con un clic, como en
// Snipe-IT. Lo usan tecnicos y administradores; dar de baja, solo el administrador.

const COLOR: Record<SituacionEquipo, string> = {
  'CON RESPONSABLE': 'green',
  'EN BODEGA': 'blue',
  'EN REPARACIÓN': 'orange',
  'SIN CUSTODIO': 'gold',
  BAJA: 'red'
}

type Filtro = SituacionEquipo | 'TODOS'
type Mover = Exclude<TipoMovimiento, 'INGRESO'>

const oGuion = (t: string | null): string => t || '-'

// Lo que dice cada movimiento en la ficha, con palabras ("de X a Y")
function textoMovimiento(m: Movimiento): string {
  switch (m.tipo) {
    case 'INGRESO':
      return `Ingresado a cargo de ${m.aCustodio ?? 'nadie'}`
    case 'CAMBIO DE CUSTODIO':
      return `Custodio cambiado de ${m.deCustodio ?? 'nadie'} a ${m.aCustodio ?? 'nadie'}`
    case 'A BODEGA':
      return `Enviado a ${m.aCustodio} (lo tenía ${m.deCustodio ?? 'nadie'})`
    case 'A REPARACIÓN':
      return 'Enviado a reparación'
    case 'REPARADO':
      return 'Reparado'
    case 'BAJA':
      return 'Dado de baja'
  }
}

function FichaDelPanel({
  equipo,
  version,
  esAdmin,
  alCerrar,
  alEditar,
  alMover,
  alActa
}: {
  equipo: Equipo | null
  // Cambia cada vez que el equipo se mueve o se corrige, para volver a pedir sus movimientos
  version: number
  esAdmin: boolean
  alCerrar: () => void
  alEditar: (e: Equipo) => void
  alMover: (e: Equipo, tipo: Mover) => void
  // Acta de entrega-recepcion de un movimiento (paso 4)
  alActa: (movimiento: number) => void
}): React.JSX.Element {
  // Los movimientos se guardan con el equipo y la version que se pidieron: si no coinciden con los
  // de ahora, todavia se estan cargando
  const [leidos, setLeidos] = useState<{ clave: string; lista: Movimiento[] } | null>(null)
  const [error, setError] = useState('')
  const clave = equipo ? `${equipo.id}-${version}` : ''
  const movimientos = leidos && leidos.clave === clave ? leidos.lista : null

  useEffect(() => {
    if (!equipo) return
    window.api
      .movimientosEquipo(equipo.id)
      .then((lista) => setLeidos({ clave: `${equipo.id}-${version}`, lista }))
      .catch((err) => setError(limpiarError(err)))
  }, [equipo, version])

  const activo = equipo && equipo.situacion !== 'BAJA'
  return (
    <PanelLateral
      abierto={!!equipo}
      alCerrar={alCerrar}
      ancho="amplio"
      titulo={equipo ? `Equipo ${nombreDeEquipo(equipo)}` : ''}
      extra={equipo && <Tag color={COLOR[equipo.situacion]}>{equipo.situacion}</Tag>}
    >
      {equipo && (
        <>
          {activo && (
            <Space wrap style={{ marginBottom: 16 }}>
              {!equipo.enReparacion && (
                <BotonConAyuda
                  ayuda={
                    'Permite entregar este equipo a otra persona o a un lugar. El cambio queda en el historial del equipo.'
                  }
                  type="primary"
                  icon={<SwapOutlined />}
                  onClick={() => alMover(equipo, 'CAMBIO DE CUSTODIO')}
                >
                  Cambiar custodio
                </BotonConAyuda>
              )}
              {!equipo.enReparacion && equipo.situacion !== 'EN BODEGA' && (
                <BotonConAyuda
                  ayuda={
                    'Registra que este equipo vuelve a la bodega de TICs y queda disponible para entregarlo a otra persona.'
                  }
                  icon={<InboxOutlined />}
                  onClick={() => alMover(equipo, 'A BODEGA')}
                >
                  A la bodega
                </BotonConAyuda>
              )}
              {equipo.enReparacion ? (
                <BotonConAyuda
                  ayuda={
                    'Registra que el equipo terminó su reparación y vuelve a estar disponible para su responsable.'
                  }
                  icon={<CheckOutlined />}
                  onClick={() => alMover(equipo, 'REPARADO')}
                >
                  Reparado
                </BotonConAyuda>
              ) : (
                <BotonConAyuda
                  ayuda={
                    'Registra que el equipo necesita reparación. Conserva a la persona responsable y deja constancia del movimiento.'
                  }
                  icon={<ToolOutlined />}
                  onClick={() => alMover(equipo, 'A REPARACIÓN')}
                >
                  A reparación
                </BotonConAyuda>
              )}
              <BotonConAyuda
                ayuda={
                  'Abre la ficha para corregir datos como marca, serie o ubicación. Para cambiar al responsable, use Cambiar custodio.'
                }
                icon={<EditOutlined />}
                onClick={() => alEditar(equipo)}
              >
                Corregir datos
              </BotonConAyuda>
              {esAdmin && (
                <BotonConAyuda
                  ayuda={
                    'Permite retirar este equipo del uso y escribir el motivo. Su historial se conserva y después no podrá asignarlo desde el panel.'
                  }
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => alMover(equipo, 'BAJA')}
                >
                  Dar de baja
                </BotonConAyuda>
              )}
            </Space>
          )}
          <Descriptions size="small" bordered column={2} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Custodio" span={2}>
              {equipo.custodio ?? <Tag color="gold">Sin custodio</Tag>}
              {equipo.responsableCedula && (
                <Tag style={{ marginLeft: 6 }}>C.I. {equipo.responsableCedula}</Tag>
              )}
            </Descriptions.Item>
            {/* Tres datos separados (052): de que inventario es, donde esta y quien lo tiene */}
            <Descriptions.Item label="Reparto (inventario)">{equipo.reparto}</Descriptions.Item>
            <Descriptions.Item label="Ubicación">
              {ubicacionDeEquipo({ ...equipo, reparto: null }) ?? '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Usuario">{oGuion(equipo.usuario)}</Descriptions.Item>
            <Descriptions.Item label="Correo">{oGuion(equipo.correo)}</Descriptions.Item>
            <Descriptions.Item label="Código TIC">
              <b>{equipo.codigoTic}</b>
            </Descriptions.Item>
            <Descriptions.Item label="Código del bien">{oGuion(equipo.codigo)}</Descriptions.Item>
            <Descriptions.Item label="Serie">{oGuion(equipo.serial)}</Descriptions.Item>
            <Descriptions.Item label="Nombre del dispositivo">
              {oGuion(equipo.nombre)}
            </Descriptions.Item>
            <Descriptions.Item label="Tipo">{oGuion(equipo.tipo)}</Descriptions.Item>
            <Descriptions.Item label="Marca">{oGuion(equipo.marca)}</Descriptions.Item>
            <Descriptions.Item label="Modelo">{oGuion(equipo.modelo)}</Descriptions.Item>
            <Descriptions.Item label="Procesador">{oGuion(equipo.procesador)}</Descriptions.Item>
            <Descriptions.Item label="RAM">{oGuion(equipo.memoria)}</Descriptions.Item>
            <Descriptions.Item label="Disco">{oGuion(equipo.almacenamiento)}</Descriptions.Item>
            <Descriptions.Item label="Sistema operativo">
              {oGuion(equipo.sistema)}
            </Descriptions.Item>
            <Descriptions.Item label="IP">{oGuion(equipo.ip)}</Descriptions.Item>
            <Descriptions.Item label="MAC">{oGuion(equipo.mac)}</Descriptions.Item>
            <Descriptions.Item label="Conexión">{oGuion(equipo.conexion)}</Descriptions.Item>
            <Descriptions.Item label="Directorio Activo">
              {oGuion(equipo.directorioActivo)}
            </Descriptions.Item>
            <Descriptions.Item label="Propiedad" span={2}>
              {equipo.propiedad === 'PERSONAL' ? (
                <Tag color="orange">PERSONAL</Tag>
              ) : (
                'INSTITUCIONAL'
              )}
            </Descriptions.Item>
          </Descriptions>
          <Card type="inner" size="small" className="recuadro" title="Movimientos">
            {error && <Alert type="error" showIcon title={error} />}
            {movimientos && movimientos.length === 0 ? (
              <Empty description="Este equipo todavía no tiene movimientos." />
            ) : (
              <Timeline
                items={(movimientos ?? []).map((m) => ({
                  children: (
                    <>
                      <b>{fechaHora(m.fecha)}</b> {textoMovimiento(m)}
                      {m.motivo && <div style={{ fontSize: 12 }}>Motivo: {m.motivo}</div>}
                      <div style={{ fontSize: 12, opacity: 0.6 }}>
                        Movimiento N.º {m.id}, por {m.usuario}
                        {m.pc ? ` en la PC ${m.pc}` : ''}
                      </div>
                      <BotonConAyuda
                        ayuda={
                          'Prepara un documento PDF del movimiento de entrega o recepción del equipo, para guardarlo, imprimirlo y firmarlo.'
                        }
                        size="small"
                        type="link"
                        icon={<PrinterOutlined />}
                        style={{ paddingInline: 0 }}
                        onClick={() => alActa(m.id)}
                      >
                        Imprimir acta
                      </BotonConAyuda>
                    </>
                  )
                }))}
              />
            )}
          </Card>
        </>
      )}
    </PanelLateral>
  )
}

function PanelEquipos(): React.JSX.Element {
  const { message, modal } = AntApp.useApp()
  const esAdmin = useSesion()?.rol === 'admin'
  const [resumen, setResumen] = useState<ResumenEquipos | null>(null)
  const [equipos, setEquipos] = useState<Equipo[] | null>(null)
  // Desde Altas (2026-11-30): se abre buscando a la persona del ticket y con "Volver a Altas"
  // Desde el Rastreo: busca el equipo y abre su ficha (abrirId)
  // Desde Altas con una persona sin equipos: asignarA es su cedula; se abre en la bodega
  const desde = useLocation().state as {
    buscar?: string
    desdeAltas?: boolean
    abrirId?: number
    asignarA?: string
  } | null
  const navegar = useNavigate()
  const [inicial] = useState(desde?.buscar ?? '')
  const desdeAltas = desde?.desdeAltas === true
  const [abrirId] = useState(desde?.abrirId)
  const [asignarA] = useState(desde?.asignarA ?? '')
  const [texto, setTexto] = useState(inicial)
  const [filtro, setFiltro] = useState<Filtro>(asignarA ? 'EN BODEGA' : 'TODOS')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [abierto, setAbierto] = useState<Equipo | null>(null)
  const [version, setVersion] = useState(0)
  // Formulario: undefined cerrado, null ingresar uno nuevo, un equipo para corregirlo
  const [formulario, setFormulario] = useState<Equipo | null | undefined>(undefined)
  const [movimiento, setMovimiento] = useState<{ equipo: Equipo; tipo: Mover } | null>(null)
  const [componente, setComponente] = useState<FiltroComponente | null>(null)
  const [parque, setParque] = useState<PaginaParque | null>(null)
  const [detalleComponente, setDetalleComponente] = useState<{
    filtro: FiltroComponente
    texto: string
    situacion: SituacionEquipo | null
  } | null>(null)
  const solicitud = useRef(0)
  const mostrados = equipos ?? []

  const cargar = useCallback(
    async (
      busqueda: string,
      f: Filtro,
      c: FiltroComponente | null = null,
      pagina = 1
    ): Promise<void> => {
      const numero = ++solicitud.current
      setCargando(true)
      setError('')
      try {
        const [lista, r] = await Promise.all([
          window.api.paginaParque({
            texto: busqueda,
            situacion: f === 'TODOS' ? null : f,
            componente: c,
            pagina
          }),
          window.api.resumenEquipos()
        ])
        if (numero !== solicitud.current) return
        setEquipos(lista.equipos)
        setParque(lista)
        setComponente(c)
        setResumen(r)
      } catch (err) {
        if (numero === solicitud.current) {
          setError(limpiarError(err))
          setEquipos([])
          setParque(null)
          setComponente(null)
        }
      } finally {
        if (numero === solicitud.current) setCargando(false)
      }
    },
    []
  )

  // Al abrir, todos los equipos, o los de la persona si viene de Altas (los setState van dentro de
  // la promesa, como en las otras pantallas)
  useEffect(() => {
    const controlSolicitud = solicitud
    let vigente = true
    void Promise.resolve().then(() => cargar(inicial, asignarA ? 'EN BODEGA' : 'TODOS'))
    if (abrirId) {
      window.api
        .equipoDelPanel(abrirId)
        .then((e) => vigente && setAbierto(e))
        .catch(() => undefined)
    }
    return () => {
      vigente = false
      controlSolicitud.current++
    }
  }, [cargar, inicial, abrirId, asignarA])

  // Despues de ingresar, corregir o mover: la lista, las cifras y la ficha abierta al dia
  async function refrescar(id: number): Promise<void> {
    await cargar(texto, filtro)
    try {
      const e = await window.api.equipoDelPanel(id)
      setAbierto((a) => (a && a.id === id ? e : a))
    } catch {
      // Si no se puede leer, la ficha queda como estaba
    }
    setVersion((v) => v + 1)
  }

  // Informe en Excel de los equipos que se ven (con la busqueda y el filtro de situacion)
  const [exportando, setExportando] = useState(false)
  async function descargarExcel(): Promise<void> {
    setExportando(true)
    try {
      const ruta = await window.api.equiposExcel(
        texto,
        filtro === 'TODOS' ? null : filtro,
        componente
      )
      if (ruta) avisoGuardado(message, 'Informe', ruta)
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setExportando(false)
    }
  }

  // El acta de entrega-recepcion en PDF (paso 4), para imprimirla y firmarla
  async function imprimirActa(n: number): Promise<void> {
    try {
      const ruta = await window.api.imprimirActa(n)
      if (ruta) avisoGuardado(message, 'Acta', ruta)
    } catch (err) {
      message.error(limpiarError(err))
    }
  }

  function filtrar(f: Filtro): void {
    setFiltro(f)
    void cargar(texto, f)
  }

  const cifras: { titulo: string; filtro: Filtro; icono: React.ReactNode; color: string }[] = [
    { titulo: 'Equipos en uso', filtro: 'TODOS', icono: <DatabaseOutlined />, color: '#1677ff' },
    {
      titulo: 'Con responsable',
      filtro: 'CON RESPONSABLE',
      icono: <UserOutlined />,
      color: '#389e0d'
    },
    { titulo: 'En la bodega', filtro: 'EN BODEGA', icono: <InboxOutlined />, color: '#0958d9' },
    {
      titulo: 'En reparación',
      filtro: 'EN REPARACIÓN',
      icono: <ToolOutlined />,
      color: '#d46b08'
    },
    {
      titulo: 'Sin custodio',
      filtro: 'SIN CUSTODIO',
      icono: <QuestionCircleOutlined />,
      color: '#d4b106'
    }
  ]

  const columnas: ColumnsType<Equipo> = [
    {
      title: 'Código TIC',
      dataIndex: 'codigoTic',
      width: 110,
      render: (c: string) => <b>{c}</b>
    },
    { title: 'Código del bien', dataIndex: 'codigo', width: 140, render: oGuion },
    {
      title: 'Equipo',
      key: 'equipo',
      render: (_: unknown, e) =>
        [e.nombre, [e.tipo, e.marca, e.modelo].filter(Boolean).join(' ')]
          .filter(Boolean)
          .join(' · ') || nombreDeEquipo(e)
    },
    { title: 'Usuario', dataIndex: 'usuario', width: 130, render: oGuion },
    {
      title: 'Custodio',
      key: 'custodio',
      render: (_: unknown, e) => e.custodio ?? <span style={{ opacity: 0.6 }}>Sin custodio</span>
    },
    {
      title: 'Directoría',
      key: 'directoria',
      width: 150,
      render: (_: unknown, e) => [e.directoria, e.seccion].filter(Boolean).join(' / ') || '-'
    },
    {
      title: 'Situación',
      dataIndex: 'situacion',
      width: 140,
      render: (s: SituacionEquipo) => <Tag color={COLOR[s]}>{s}</Tag>
    },
    {
      title: 'Acciones',
      key: 'opciones',
      width: 150,
      align: 'center',
      render: (_: unknown, e) => (
        <Space size={4}>
          <BotonOpcion
            tipo="ver"
            titulo="Muestra los datos de este equipo, quién está a cargo y su historial de entregas y cambios."
            icono={<FileTextOutlined />}
            onClick={() => setAbierto(e)}
          />
          <BotonOpcion
            tipo="equipo"
            titulo={
              e.situacion === 'BAJA'
                ? 'Un equipo dado de baja ya no puede entregarse a otra persona.'
                : e.enReparacion
                  ? 'Primero registre que terminó la reparación para cambiar a la persona responsable.'
                  : 'Permite entregar este equipo a otra persona o lugar y guardar el cambio de responsable.'
            }
            icono={<SwapOutlined />}
            disabled={e.situacion === 'BAJA' || e.enReparacion}
            onClick={() => setMovimiento({ equipo: e, tipo: 'CAMBIO DE CUSTODIO' })}
          />
          <BotonOpcion
            tipo="editar"
            titulo="Permite corregir la marca, serie, ubicación y otros datos de este equipo."
            icono={<EditOutlined />}
            disabled={e.situacion === 'BAJA'}
            onClick={() => setFormulario(e)}
          />
        </Space>
      )
    }
  ]

  return (
    <Card
      title={<TituloWidget icono={<DesktopOutlined />}>Panel de equipos</TituloWidget>}
      extra={
        <Space wrap>
          {desdeAltas && <BotonVolver texto="Volver a Altas" onClick={() => navegar('/altas')} />}
          {esAdmin && (
            <BotonConAyuda
              ayuda={
                'Guarda en un archivo de Excel los equipos que corresponden a la búsqueda y al filtro elegidos. Podrá elegir dónde guardarlo.'
              }
              icon={<FileExcelOutlined />}
              loading={exportando}
              onClick={descargarExcel}
            >
              Exportar Excel
            </BotonConAyuda>
          )}
          <BotonConAyuda
            ayuda={
              'Abre el formulario para registrar una computadora o equipo que todavía no consta en el inventario y elegir a la persona responsable.'
            }
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navegar('/ingresar-equipo')}
          >
            Ingresar equipo
          </BotonConAyuda>
        </Space>
      }
    >
      {asignarA && filtro === 'EN BODEGA' && (
        <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
          Equipos libres en bodega para asignar a la cédula {asignarA}.
        </Typography.Paragraph>
      )}
      {/* Desde Altas se ve solo la persona del ticket (2026-11-30): se avisa, para que no parezca que
          se perdieron los equipos, y se puede volver a ver todos */}
      {inicial && texto === inicial && (
        <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
          {mostrados.length > 0 || cargando
            ? `Mostrando solo los equipos de la cédula ${inicial} (la persona del ticket).`
            : `La cédula ${inicial} no tiene equipos asignados.`}{' '}
          {
            <Button
              size="small"
              onClick={() => {
                setTexto('')
                void cargar('', filtro)
              }}
            >
              Ver todos los equipos
            </Button>
          }
        </Typography.Paragraph>
      )}
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        {cifras.map((c) => (
          <Col key={c.titulo} xs={12} md={8} xl={4} style={{ flex: '1 1 0' }}>
            <div
              role="button"
              tabIndex={0}
              className={`cifra-filtro${filtro === c.filtro ? ' cifra-elegida' : ''}`}
              onClick={() => filtrar(c.filtro)}
              onKeyDown={(ev) => ev.key === 'Enter' && filtrar(c.filtro)}
            >
              <CifraWidget
                titulo={c.titulo}
                icono={c.icono}
                color={c.color}
                cargando={resumen === null}
                valor={resumen ? (c.filtro === 'TODOS' ? resumen.total : resumen[c.filtro]) : 0}
              />
            </div>
          </Col>
        ))}
      </Row>
      <ResumenParque
        grupos={parque?.grupos ?? []}
        total={parque?.totalConsulta ?? 0}
        cargando={cargando}
        seleccionado={detalleComponente?.filtro ?? componente}
        alFiltrar={(c) => {
          if (c)
            setDetalleComponente({
              filtro: c,
              texto,
              situacion: filtro === 'TODOS' ? null : filtro
            })
          else {
            setDetalleComponente(null)
            void cargar(texto, filtro)
          }
        }}
      />
      <Card
        type="inner"
        size="small"
        className="recuadro"
        title={<TituloWidget icono={<FilterOutlined />}>Buscar</TituloWidget>}
      >
        <Space wrap style={{ width: '100%', justifyContent: 'center' }}>
          <Input.Search
            allowClear
            enterButton="Buscar"
            placeholder="Código TIC, código del bien, serie, dispositivo, usuario, correo, IP, MAC o custodio"
            style={{ width: 460 }}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              if (!e.target.value) void cargar('', filtro)
            }}
            onSearch={(v) => void cargar(v, filtro)}
            loading={cargando}
          />

          <Segmented<Filtro>
            value={filtro}
            onChange={filtrar}
            options={[
              { value: 'TODOS', label: 'En uso' },
              { value: 'CON RESPONSABLE', label: 'Con responsable' },
              { value: 'EN BODEGA', label: 'Bodega' },
              { value: 'EN REPARACIÓN', label: 'Reparación' },
              { value: 'SIN CUSTODIO', label: 'Sin custodio' },
              { value: 'BAJA', label: `De baja (${resumen?.BAJA ?? 0})` }
            ]}
          />
        </Space>
        {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
      </Card>
      <Card
        type="inner"
        size="small"
        className="recuadro"
        title={
          cargando
            ? 'Equipos'
            : `Equipos (${parque?.totalFiltrados ?? 0}${componente ? ` de ${parque?.totalConsulta ?? 0} consultados` : ''})`
        }
      >
        <Table<Equipo>
          rowKey="id"
          size="small"
          loading={cargando}
          dataSource={mostrados}
          expandable={{
            expandedRowRender: (e) => (
              <Descriptions size="small" bordered column={{ xs: 1, sm: 2, lg: 3 }}>
                <Descriptions.Item label="Procesador registrado">
                  {oGuion(e.procesador)}
                </Descriptions.Item>
                <Descriptions.Item label="RAM registrada">{oGuion(e.memoria)}</Descriptions.Item>
                <Descriptions.Item label="Almacenamiento registrado">
                  {oGuion(e.almacenamiento)}
                </Descriptions.Item>
                <Descriptions.Item label="Sistema registrado">
                  {oGuion(e.sistema)}
                </Descriptions.Item>
                <Descriptions.Item label="Reparto">{e.reparto}</Descriptions.Item>
                <Descriptions.Item label="Directoría y sección">
                  {[e.directoria, e.seccion].filter(Boolean).join(' / ') || 'Sin asignar'}
                </Descriptions.Item>
              </Descriptions>
            )
          }}
          columns={columnas}
          pagination={{
            pageSize: 50,
            current: parque?.pagina ?? 1,
            total: parque?.totalFiltrados ?? 0,
            onChange: (pagina) => void cargar(texto, filtro, componente, pagina),
            showSizeChanger: false,
            showTotal: (n) => `${n} equipos`
          }}
          locale={{
            emptyText: texto
              ? 'No se encontraron equipos con esa búsqueda.'
              : 'Todavía no hay equipos. Use "Ingresar equipo".'
          }}
        />
      </Card>

      {detalleComponente && (
        <DetalleComponente
          {...detalleComponente}
          alCerrar={() => setDetalleComponente(null)}
          alVer={(e) => {
            setDetalleComponente(null)
            setAbierto(e)
          }}
        />
      )}
      <FichaDelPanel
        equipo={abierto}
        version={version}
        esAdmin={esAdmin}
        alCerrar={() => setAbierto(null)}
        alEditar={(e) => setFormulario(e)}
        alMover={(e, tipo) => setMovimiento({ equipo: e, tipo })}
        alActa={imprimirActa}
      />
      {/* Se crean al abrirse (key), asi cada vez empiezan limpios */}
      {formulario !== undefined && (
        <FormularioEquipo
          key={formulario?.id ?? 'nuevo'}
          equipo={formulario}
          abierto
          alCerrar={() => setFormulario(undefined)}
          alGuardar={(e) => {
            const nuevo = formulario === null
            setFormulario(undefined)
            message.success(
              nuevo ? `Equipo ${nombreDeEquipo(e)} ingresado.` : 'Datos del equipo guardados.'
            )
            void refrescar(e.id)
          }}
        />
      )}
      {movimiento && (
        <MovimientoEquipo
          key={`${movimiento.equipo.id}-${movimiento.tipo}`}
          equipo={movimiento.equipo}
          tipo={movimiento.tipo}
          cedulaInicial={asignarA || undefined}
          alCerrar={() => setMovimiento(null)}
          alMover={(n) => {
            const id = movimiento?.equipo.id
            setMovimiento(null)
            if (id) void refrescar(id)
            // El acta es opcional: se ofrece y se puede sacar
            // despues desde la ficha del equipo
            modal.confirm({
              title: `Movimiento N.º ${n} registrado`,
              content: '¿Desea el acta de entrega-recepción para imprimirla y firmarla?',
              okText: 'Imprimir acta',
              cancelText: 'Ahora no',
              onOk: () => imprimirActa(n)
            })
          }}
        />
      )}
    </Card>
  )
}

export default PanelEquipos
