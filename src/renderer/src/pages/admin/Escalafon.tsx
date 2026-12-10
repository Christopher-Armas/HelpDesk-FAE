import AyudaControl from '../../components/AyudaControl'
import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CheckOutlined,
  DeleteOutlined,
  DesktopOutlined,
  SyncOutlined,
  TeamOutlined,
  UserAddOutlined,
  UserDeleteOutlined,
  UserSwitchOutlined
} from '@ant-design/icons'
import {
  Button,
  Alert,
  App,
  Card,
  Checkbox,
  Col,
  Descriptions,
  Divider,
  Modal,
  Row,
  Space,
  Table,
  Tag,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type {
  AccionEscalafon,
  CambioEscalafon,
  CargaEscalafon,
  CargaPreparada,
  EquipoLibreEscalafon,
  ErrorEscalafon,
  RecordatorioEscalafon,
  VistaPreviaEscalafon
} from '../../../../shared/tipos'
import { fechaHora, limpiarError, soloFecha } from '../../utils/formato'
import TituloWidget from '../../components/TituloWidget'
import CifraWidget from '../../components/CifraWidget'

// "Administracion del sistema", opcion "Actualizar escalafon" (solo administrador, migracion 021).
// El escalafon lo maneja Desarrollo de Software; aqui se carga el Excel que entreguen (unas 2 veces al
// ano) en 3 pasos:
// 1. Elegir el Excel: se lee, se revisa cada fila y se carga en una tabla de paso. No cambia nada.
// 2. Revisar el resumen: nuevos, actualizados, reactivados, no vigentes, eliminados y filas con error.
// 3. Aplicar: todo o nada. Queda registrado quien lo hizo, cuando y que cambio.
// Quien ya no consta y tiene tickets o equipos queda NO vigente (no puede generar tickets); quien no
// consta y no tiene nada se elimina. Los equipos de quien ya no consta o cambia de reparto quedan sin
// responsable (081): se ven antes de aplicar y en el detalle de cada carga.

const COLOR_ACCION: Record<AccionEscalafon, string> = {
  NUEVO: 'green',
  ACTUALIZADO: 'blue',
  REACTIVADO: 'cyan',
  'NO VIGENTE': 'orange',
  ELIMINADO: 'red'
}

// Tablas segun la guia de estilo: que quepan en el ancho, con los textos largos cortados
// (al pasar el mouse se ve completo) y desplazamiento solo si la ventana es muy angosta
const columnasCambios: ColumnsType<CambioEscalafon> = [
  {
    title: 'Qué pasa',
    dataIndex: 'accion',
    width: 140,
    render: (accion: AccionEscalafon) => <Tag color={COLOR_ACCION[accion]}>{accion}</Tag>,
    filters: Object.keys(COLOR_ACCION).map((a) => ({ text: a, value: a })),
    onFilter: (valor, fila) => fila.accion === valor
  },
  { title: 'Cédula', dataIndex: 'cedula', width: 120 },
  { title: 'Nombres', dataIndex: 'nombres', ellipsis: true },
  { title: 'Detalle', dataIndex: 'detalle', ellipsis: true, render: (d: string | null) => d || '-' }
]

const columnasErrores: ColumnsType<ErrorEscalafon> = [
  { title: 'Fila', dataIndex: 'fila', width: 70 },
  { title: 'Cédula', dataIndex: 'cedula', width: 120, render: (c: string) => c || '-' },
  { title: 'Nombres', dataIndex: 'nombres', ellipsis: true, render: (n: string) => n || '-' },
  { title: 'Motivo', dataIndex: 'motivo', ellipsis: true }
]

// Equipos que quedan sin responsable (081)
const columnasEquiposLibres: ColumnsType<EquipoLibreEscalafon> = [
  { title: 'Equipo', dataIndex: 'equipo', width: 110 },
  { title: 'Tipo', dataIndex: 'tipo', width: 120, render: (t: string | null) => t || '-' },
  { title: 'Reparto del equipo', dataIndex: 'reparto', width: 140 },
  {
    title: 'Estaba a cargo de',
    dataIndex: 'persona',
    ellipsis: true,
    render: (p: string | null, f) => p || f.cedula
  },
  { title: 'Por qué', dataIndex: 'motivo', ellipsis: true }
]

function TablaEquiposLibres({ filas }: { filas: EquipoLibreEscalafon[] }): React.JSX.Element {
  return (
    <Table
      rowKey="equipoId"
      size="middle"
      tableLayout="fixed"
      scroll={{ x: 760 }}
      columns={columnasEquiposLibres}
      dataSource={filas}
      pagination={{ pageSize: 10, showSizeChanger: false }}
    />
  )
}

// Los numeros del resumen, en el mismo orden antes y despues de aplicar. Cada numero en su casilla:
// 6 por fila en pantalla ancha, 3 en una mediana y 2 en una angosta.
function Resumen({ r }: { r: VistaPreviaEscalafon }): React.JSX.Element {
  // Cada cifra como un widget, con su icono y color. Las dos ultimas pintan el
  // numero si son mas de 0, como antes.
  const datos: {
    titulo: string
    valor: number
    icono: React.ReactNode
    color: string
    destacar?: boolean
  }[] = [
    { titulo: 'Personas nuevas', valor: r.nuevos, icono: <UserAddOutlined />, color: '#389e0d' },
    {
      titulo: 'Personas actualizadas',
      valor: r.actualizados,
      icono: <SyncOutlined />,
      color: '#1677ff'
    },
    {
      titulo: 'Personas reactivadas',
      valor: r.reactivados,
      icono: <UserSwitchOutlined />,
      color: '#08979c'
    },
    {
      titulo: 'Personas sin cambios',
      valor: r.sinCambios,
      icono: <CheckOutlined />,
      color: '#8c8c8c'
    },
    {
      titulo: 'Personas que pasan a no vigentes',
      valor: r.noVigentes,
      icono: <UserDeleteOutlined />,
      color: '#d46b08',
      destacar: true
    },
    {
      titulo: 'Personas que se eliminan',
      valor: r.eliminados,
      icono: <DeleteOutlined />,
      color: '#cf1322',
      destacar: true
    }
  ]
  return (
    <Row gutter={[16, 16]}>
      {datos.map((d) => (
        <Col key={d.titulo} flex="1 1 180px">
          <CifraWidget {...d} />
        </Col>
      ))}
    </Row>
  )
}

function Escalafon({
  alCambiarPendiente
}: {
  alCambiarPendiente: (texto: string | null) => void
}): React.JSX.Element {
  const { message, modal } = App.useApp()
  const [cargas, setCargas] = useState<CargaEscalafon[]>([])
  const [aviso, setAviso] = useState<RecordatorioEscalafon | null>(null)
  const [preparada, setPreparada] = useState<CargaPreparada | null>(null)
  const [cambios, setCambios] = useState<CambioEscalafon[]>([])
  const [libres, setLibres] = useState<EquipoLibreEscalafon[]>([])
  const [confirmoCompleto, setConfirmoCompleto] = useState(false)
  const [ocupado, setOcupado] = useState<'leyendo' | 'aplicando' | null>(null)
  const [error, setError] = useState('')
  // Detalle de una carga anterior
  const [detalle, setDetalle] = useState<{
    carga: CargaEscalafon
    filas: CambioEscalafon[]
    libres: EquipoLibreEscalafon[]
  } | null>(null)

  const cargarHistorial = useCallback(async (): Promise<void> => {
    try {
      const [lista, recordatorio] = await Promise.all([
        window.api.cargasEscalafon(),
        window.api.recordatorioEscalafon()
      ])
      setCargas(lista)
      setAviso(recordatorio)
    } catch (err) {
      setError(`No se pudo cargar el historial: ${limpiarError(err)}`)
    }
  }, [])

  useEffect(() => {
    // La primera carga va en una promesa: React no quiere cambios de estado directos en el efecto
    void Promise.resolve().then(cargarHistorial)
  }, [cargarHistorial])

  // Con un archivo revisado sin aplicar, salir de la pantalla o cerrar pide confirmar (App.tsx)
  const cargaPendiente = preparada?.vistaPrevia.carga ?? null
  const pendienteRef = useRef<number | null>(null)
  useEffect(() => {
    pendienteRef.current = cargaPendiente
    alCambiarPendiente(cargaPendiente === null ? null : 'Tiene el escalafón revisado sin aplicar.')
  }, [cargaPendiente, alCambiarPendiente])
  // Si sale sin aplicar, la carga de paso se descarta y el aviso se quita
  useEffect(
    () => () => {
      const carga = pendienteRef.current
      if (carga === null) return
      alCambiarPendiente(null)
      window.api.descartarEscalafon(carga).catch(() => {})
    },
    [alCambiarPendiente]
  )

  async function elegir(): Promise<void> {
    setError('')
    setOcupado('leyendo')
    try {
      const resultado = await window.api.elegirExcelEscalafon()
      if (!resultado) return
      const carga = resultado.vistaPrevia.carga
      const [lista, equipos] = await Promise.all([
        window.api.cambiosEscalafon(carga),
        window.api.equiposLibresEscalafon(carga)
      ])
      setCambios(lista)
      setLibres(equipos)
      setConfirmoCompleto(false)
      setPreparada(resultado)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setOcupado(null)
    }
  }

  async function descartar(): Promise<void> {
    if (!preparada) return
    try {
      await window.api.descartarEscalafon(preparada.vistaPrevia.carga)
    } catch {
      // Si no se pudo descartar, la proxima carga la reemplaza igual
    }
    setPreparada(null)
    setCambios([])
    setLibres([])
  }

  function aplicar(): void {
    if (!preparada) return
    const r = preparada.vistaPrevia
    modal.confirm({
      title: '¿Aplicar el escalafón nuevo?',
      width: 560,
      content: (
        <>
          <p>
            Archivo: <b>{preparada.archivo}</b>
          </p>
          <ul style={{ paddingLeft: 20 }}>
            <li>{r.nuevos} personas nuevas</li>
            <li>{r.actualizados} con datos actualizados</li>
            <li>{r.reactivados} reactivadas</li>
            <li>{r.noVigentes} pasan a no vigentes (ya no podrán generar tickets)</li>
            <li>
              <b>{r.eliminados} se eliminan</b> (no constan y no tienen tickets ni equipos)
            </li>
            {libres.length > 0 && (
              <li>
                <b>{libres.length} equipos quedan sin responsable</b> (de quien ya no consta o
                cambia de reparto)
              </li>
            )}
          </ul>
          <p>Se aplica todo de una vez. Queda registrado con su usuario.</p>
        </>
      ),
      okText: 'Sí, aplicar',
      cancelText: 'Revisar',
      onOk: async () => {
        setOcupado('aplicando')
        try {
          const hecho = await window.api.aplicarEscalafon(r.carga, confirmoCompleto)
          setPreparada(null)
          setCambios([])
          setLibres([])
          message.success(
            `Escalafón actualizado: ${hecho.nuevos} nuevos, ${hecho.actualizados} actualizados, ${hecho.noVigentes} no vigentes y ${hecho.eliminados} eliminados` +
              (hecho.equiposLibres
                ? `. ${hecho.equiposLibres} equipos quedaron sin responsable: están en el detalle de esta carga.`
                : ''),
            8
          )
          await cargarHistorial()
        } catch (err) {
          setError(`No se aplicó nada: ${limpiarError(err)}`)
        } finally {
          setOcupado(null)
        }
      }
    })
  }

  async function verDetalle(carga: CargaEscalafon): Promise<void> {
    try {
      const [filas, equipos] = await Promise.all([
        window.api.detalleCargaEscalafon(carga.id),
        window.api.equiposLibresEscalafon(carga.id)
      ])
      setDetalle({ carga, filas, libres: equipos })
    } catch (err) {
      setError(`No se pudo traer el detalle: ${limpiarError(err)}`)
    }
  }

  const columnasHistorial: ColumnsType<CargaEscalafon> = [
    { title: 'Fecha', dataIndex: 'aplicadaEn', width: 150, render: (f: string) => fechaHora(f) },
    { title: 'Archivo', dataIndex: 'archivo', ellipsis: true },
    { title: 'Administrador', dataIndex: 'administrador', width: 130 },
    { title: 'Personas', dataIndex: 'filasValidas', width: 90 },
    { title: 'Nuevos', dataIndex: 'nuevos', width: 80 },
    { title: 'Actualizados', dataIndex: 'actualizados', width: 110 },
    { title: 'No vigentes', dataIndex: 'noVigentes', width: 100 },
    { title: 'Eliminados', dataIndex: 'eliminados', width: 100 },
    {
      title: '',
      width: 110,
      // La carga inicial no tiene detalle: es el escalafon con el que se empezo
      render: (_v, fila) =>
        fila.administrador === 'inicial' ? null : (
          <Button size="small" onClick={() => verDetalle(fila)}>
            Ver detalle
          </Button>
        )
    }
  ]

  const r = preparada?.vistaPrevia
  const puedeAplicar = !!r && (!r.pocos || confirmoCompleto) && ocupado === null

  return (
    <Card
      title={
        <TituloWidget
          icono={<TeamOutlined />}
          ayuda={
            <>
              Elija el Excel (.xlsx) o el CSV del escalafón que entregó Desarrollo de Software.
              <br />
              <br />
              El archivo debe tener una fila de títulos con CEDULA, NOMBRES (o APELLIDOS y NOMBRES),
              SEXO, GRADO y REPARTO, y si hay, TELEF. Pueden estar en cualquier orden y con más
              columnas. Si es un Excel antiguo (.xls), guárdelo antes como .xlsx o CSV.
              <br />
              <br />
              Quien ya no consta y tiene tickets o equipos queda <b>no vigente</b>: se conservan sus
              tickets, pero ya no puede generar nuevos. Quien ya no consta y no tiene nada se
              elimina. Si alguien vuelve a aparecer en otro Excel, se reactiva solo.
              <br />
              <br />
              Los equipos de quien ya no consta o pasa a otro reparto quedan <b>
                sin responsable
              </b>{' '}
              y se ven en la lista antes de aplicar. Después se buscan en Control de equipos con el
              filtro Sin responsable.
            </>
          }
        >
          Actualizar escalafón
        </TituloWidget>
      }
      // Con un Excel en revision, los botones van en la cabecera (guia de estilo), lejos del resumen
      extra={
        preparada && (
          <Space wrap>
            <BotonConAyuda
              ayuda="Guarda en el escalafón los cambios que acaba de revisar. Compruebe los resultados antes de confirmar."
              type="primary"
              disabled={!puedeAplicar}
              loading={ocupado === 'aplicando'}
              onClick={aplicar}
            >
              Aplicar
            </BotonConAyuda>
            <Button disabled={ocupado !== null} onClick={descartar}>
              Cancelar
            </Button>
          </Space>
        )
      }
    >
      {aviso?.toca && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          title={
            aviso.ultima
              ? `Ya toca actualizar el escalafón: la última actualización fue el ${soloFecha(aviso.ultima)} (hace más de ${aviso.meses} meses).`
              : 'Todavía no se ha cargado ningún escalafón.'
          }
        />
      )}

      {!preparada && (
        <>
          <Typography.Paragraph>
            <b>No se cambia nada hasta que presione &quot;Aplicar&quot;</b>: antes verá un resumen.
          </Typography.Paragraph>
          <Button type="primary" loading={ocupado === 'leyendo'} onClick={elegir}>
            Elegir el Excel o CSV…
          </Button>
        </>
      )}

      {preparada && r && (
        <>
          <Descriptions
            bordered
            size="small"
            column={{ xs: 1, md: 2 }}
            style={{ marginBottom: 24 }}
          >
            <Descriptions.Item label="Archivo">{preparada.archivo}</Descriptions.Item>
            <Descriptions.Item label="Personas válidas en el Excel">
              {r.filasValidas}
            </Descriptions.Item>
            <Descriptions.Item label="Vigentes ahora en la base">
              {r.vigentesActuales}
            </Descriptions.Item>
            <Descriptions.Item label="Filas con error (no se cargan)">
              {preparada.totalErrores}
            </Descriptions.Item>
            {r.gradosNuevos.length > 0 && (
              <Descriptions.Item label="Grados nuevos">
                {r.gradosNuevos.join(', ')}
              </Descriptions.Item>
            )}
            {r.repartosNuevos.length > 0 && (
              <Descriptions.Item label="Repartos nuevos">
                {r.repartosNuevos.join(', ')}
              </Descriptions.Item>
            )}
          </Descriptions>

          <Resumen r={r} />

          {r.pocos && (
            <Alert
              type="error"
              showIcon
              style={{ marginTop: 24 }}
              title={`El Excel trae ${r.filasValidas} personas y ahora hay ${r.vigentesActuales} vigentes. ¿Es el archivo completo?`}
              description={
                <AyudaControl ayuda="Confirma que revisó el archivo completo aunque contenga menos personas que el escalafón vigente. Compruebe la diferencia antes de aplicar.">
                  <Checkbox
                    checked={confirmoCompleto}
                    onChange={(e) => setConfirmoCompleto(e.target.checked)}
                  >
                    Sí, revisé que el archivo está completo y quiero aplicarlo
                  </Checkbox>
                </AyudaControl>
              }
            />
          )}

          <Divider titlePlacement="start">Quiénes cambian ({cambios.length})</Divider>
          <Table
            rowKey="cedula"
            size="middle"
            tableLayout="fixed"
            scroll={{ x: 700 }}
            columns={columnasCambios}
            dataSource={cambios}
            pagination={{ pageSize: 10, showSizeChanger: false }}
          />

          {libres.length > 0 && (
            <>
              <Divider titlePlacement="start">
                <DesktopOutlined /> Equipos que quedan sin responsable ({libres.length})
              </Divider>
              <Typography.Paragraph type="secondary">
                Al aplicar, quedan libres para asignarlos a otra persona. Queda anotado en el
                historial de cada equipo.
              </Typography.Paragraph>
              <TablaEquiposLibres filas={libres} />
            </>
          )}

          {preparada.totalErrores > 0 && (
            <>
              <Divider titlePlacement="start">
                Filas con error ({preparada.totalErrores}
                {preparada.totalErrores > preparada.errores.length &&
                  `, se muestran las primeras ${preparada.errores.length}`}
                )
              </Divider>
              <Table
                rowKey="fila"
                size="middle"
                tableLayout="fixed"
                scroll={{ x: 700 }}
                columns={columnasErrores}
                dataSource={preparada.errores}
                pagination={{ pageSize: 10, showSizeChanger: false }}
              />
            </>
          )}
        </>
      )}

      {error && <Alert type="error" showIcon style={{ marginTop: 16 }} title={error} />}

      <Divider titlePlacement="start" style={{ marginTop: 32 }}>
        Actualizaciones anteriores
      </Divider>
      <Table
        rowKey="id"
        size="middle"
        tableLayout="fixed"
        scroll={{ x: 1000 }}
        columns={columnasHistorial}
        dataSource={cargas}
        pagination={false}
      />

      <Modal
        open={detalle !== null}
        title={
          detalle && `Detalle del ${fechaHora(detalle.carga.aplicadaEn)} (${detalle.carga.archivo})`
        }
        width={900}
        footer={null}
        onCancel={() => setDetalle(null)}
      >
        <Table
          rowKey="cedula"
          size="middle"
          tableLayout="fixed"
          scroll={{ x: 700 }}
          columns={columnasCambios}
          dataSource={detalle?.filas ?? []}
          pagination={{ pageSize: 10, showSizeChanger: false }}
        />
        {detalle && detalle.libres.length > 0 && (
          <>
            <Divider titlePlacement="start">
              Equipos que quedaron sin responsable ({detalle.libres.length})
            </Divider>
            <TablaEquiposLibres filas={detalle.libres} />
          </>
        )}
      </Modal>
    </Card>
  )
}

export default Escalafon
