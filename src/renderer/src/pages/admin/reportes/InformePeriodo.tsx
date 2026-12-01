import EtiquetaConAyuda from '../../../components/EtiquetaConAyuda'
import BotonConAyuda from '../../../components/BotonConAyuda'
import { useEffect, useState } from 'react'
import {
  Button,
  Alert,
  App as AntApp,
  Card,
  Col,
  DatePicker,
  Empty,
  Row,
  Space,
  Statistic,
  Table,
  Typography
} from 'antd'
import {
  AppstoreOutlined,
  BarChartOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  FilePdfOutlined,
  InboxOutlined,
  StopOutlined,
  UserOutlined
} from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { ESTADOS, type TicketConsulta } from '../../../../../shared/tipos'
import { rangoTrimestre } from '../../../utils/fechas'
import { limpiarError } from '../../../utils/formato'
import PastelesReporte from './PastelesReporte'
import TituloWidget from '../../../components/TituloWidget'
import SelectorReparto from '../../../components/SelectorReparto'
import { filtrarReparto, TODOS, useRepartoVista } from '../../../utils/repartoVista'

// Informe del mes y del trimestre: no es una lista de tickets
// (eso es Reporte personalizado), son las cifras del periodo para el jefe. Cuenta los tickets
// registrados en el periodo: cuantos llegaron, cuantos se solucionaron, cuantos siguen abiertos,
// por categoria y por tecnico. El trimestre compara sus 3 meses. El tiempo promedio se quito
// (2026-11-30, pedido de Christopher): no le veia utilidad.
// "Exportar PDF" guarda lo mismo que se ve, para imprimirlo.

type Unidad = 'mes' | 'trimestre'

const ABIERTOS: number[] = [
  ESTADOS.PENDIENTE,
  ESTADOS.EN_PROCESO,
  ESTADOS.EN_ESPERA,
  ESTADOS.ARCHIVADO
]

interface Cifras {
  llegaron: number
  solucionados: number
  abiertos: number
  anulados: number
  noSolucionados: number
}

function cifras(lista: TicketConsulta[]): Cifras {
  const solucionados = lista.filter((t) => t.estadoId === ESTADOS.SOLUCIONADO)
  return {
    llegaron: lista.length,
    solucionados: solucionados.length,
    abiertos: lista.filter((t) => ABIERTOS.includes(t.estadoId)).length,
    anulados: lista.filter((t) => t.estadoId === ESTADOS.ANULADO).length,
    noSolucionados: lista.filter((t) => t.estadoId === ESTADOS.NO_SOLUCIONADO).length
  }
}

// Agrupa por categoria o por tecnico, de mayor a menor
function agrupar(
  lista: TicketConsulta[],
  clave: (t: TicketConsulta) => string
): (Cifras & { nombre: string })[] {
  const grupos = new Map<string, TicketConsulta[]>()
  for (const t of lista) grupos.set(clave(t), [...(grupos.get(clave(t)) ?? []), t])
  return [...grupos.entries()]
    .map(([nombre, tickets]) => ({ nombre, ...cifras(tickets) }))
    .sort((a, b) => b.llegaron - a.llegaron)
}

const porciento = (parte: number, total: number): string =>
  total === 0 ? '' : ` (${Math.round((parte / total) * 100)} %)`

function InformePeriodo({ unidad }: { unidad: Unidad }): React.JSX.Element {
  const hoy = dayjs()
  const [elegido, setElegido] = useState<Dayjs>(hoy)
  const [desde, hasta] =
    unidad === 'mes' ? [elegido.startOf('month'), elegido.endOf('month')] : rangoTrimestre(elegido)
  const [tickets, setTickets] = useState<TicketConsulta[] | null>(null)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const { message } = AntApp.useApp()

  const desdeIso = desde.startOf('day').toISOString()
  const hastaIso = hasta.add(1, 'day').startOf('day').toISOString()
  useEffect(() => {
    let vigente = true
    const cargar = (): void => {
      window.api
        .ticketsReporte(desdeIso, hastaIso)
        .then((lista) => {
          if (!vigente) return
          setTickets(lista)
          setError('')
        })
        .catch((err) => {
          if (vigente) setError(`No se pudo cargar el informe: ${limpiarError(err)}`)
        })
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [desdeIso, hastaIso])

  // Por reparto (2026-11-30): "todos" junta todos los repartos; se puede elegir uno
  const reparto = useRepartoVista()
  const lista = filtrarReparto(tickets ?? [], reparto.valor)
  const deReparto = reparto.valor && reparto.valor !== TODOS ? ` · Reparto ${reparto.valor}` : ''
  // Sin tickets en el periodo: un solo aviso en vez de pasteles y tablas vacias, y sin PDF vacio
  const sinTickets = tickets !== null && lista.length === 0
  const total = cifras(lista)
  const nombrePeriodo =
    unidad === 'mes'
      ? desde.format('MMMM [de] YYYY')
      : `${Math.floor(desde.month() / 3) + 1}.º trimestre de ${desde.year()} (${desde.format('MMMM')} a ${hasta.format('MMMM')})`

  const columnasGrupo = (titulo: string): object[] => [
    { title: titulo, dataIndex: 'nombre' },
    { title: 'Tickets recibidos', dataIndex: 'llegaron', width: 140, align: 'right' },
    {
      title: 'Tickets solucionados',
      key: 'sol',
      width: 140,
      align: 'right',
      render: (_: unknown, f: Cifras) => `${f.solucionados}${porciento(f.solucionados, f.llegaron)}`
    },
    { title: 'Tickets abiertos', dataIndex: 'abiertos', width: 140, align: 'right' }
  ]

  // Trimestre: sus 3 meses, uno al lado del otro
  const meses =
    unidad === 'trimestre'
      ? [0, 1, 2].map((i) => {
          const mes = desde.add(i, 'month')
          const delMes = lista.filter((t) => dayjs(t.creadoEn).isSame(mes, 'month'))
          return { nombre: mes.format('MMMM'), ...cifras(delMes) }
        })
      : []

  // Las tablas del informe: las mismas en la pantalla y en el PDF
  const tablas = [
    ...(unidad === 'trimestre'
      ? [{ titulo: 'Tickets mes a mes', columna: 'Mes', filas: meses }]
      : []),
    {
      titulo: 'Tickets por categoría',
      columna: 'Categoría',
      filas: agrupar(lista, (t) => t.categoria ?? 'Sin categoría todavía')
    },
    {
      titulo: 'Tickets por técnico',
      columna: 'Técnico',
      filas: agrupar(lista, (t) => t.tecnico ?? 'Sin asignar')
    }
  ]
  // Cada cifra dice de que es ("Tickets anulados", no solo "Anulados") y debajo que cuenta
  // ("Llegaron" o "Solucionados" solos no se entendian). Cada una con su icono y color, como los widgets de Windows que le
  // gustaron. Salen igual en la pantalla y en el PDF (sin los iconos).
  const periodo = unidad === 'mes' ? 'el mes' : 'el trimestre'
  const tarjetas: {
    titulo: string
    valor: string | number
    sufijo?: string
    ayuda: string
    icono: React.ReactNode
    color: string
  }[] = [
    {
      titulo: 'Tickets recibidos',
      valor: total.llegaron,
      ayuda: `Tickets registrados en ${periodo}`,
      icono: <InboxOutlined />,
      color: '#1677ff'
    },
    {
      titulo: 'Tickets solucionados',
      valor: total.solucionados,
      sufijo: porciento(total.solucionados, total.llegaron),
      ayuda: 'El % es sobre los tickets recibidos',
      icono: <CheckCircleOutlined />,
      color: '#389e0d'
    },
    {
      titulo: 'Tickets abiertos',
      valor: total.abiertos,
      ayuda: 'Esperando atención, siendo atendidos, en espera o archivados',
      icono: <ClockCircleOutlined />,
      color: '#d48806'
    },
    {
      titulo: 'Tickets no solucionados',
      valor: total.noSolucionados,
      ayuda: 'Se cerraron al pasar todos los plazos sin arreglo',
      icono: <CloseCircleOutlined />,
      color: '#d4380d'
    },
    {
      titulo: 'Tickets anulados',
      valor: total.anulados,
      ayuda: 'Dados de baja en Bajas',
      icono: <StopOutlined />,
      color: '#cf1322'
    }
  ]
  const tituloInforme = unidad === 'mes' ? 'Informe del mes' : 'Informe del trimestre'

  async function descargar(): Promise<void> {
    setGuardando(true)
    try {
      const ruta = await window.api.informePdf({
        titulo: tituloInforme,
        periodo: `${nombrePeriodo}${deReparto}`,
        cifras: tarjetas.map((c) => ({
          titulo: c.titulo,
          valor: `${c.valor}${c.sufijo ?? ''}`,
          ayuda: c.ayuda
        })),
        tablas: tablas.map((t) => ({
          titulo: t.titulo,
          columnas: [t.columna, 'Tickets recibidos', 'Tickets solucionados', 'Tickets abiertos'],
          filas: t.filas.map((f) => [
            f.nombre,
            String(f.llegaron),
            `${f.solucionados}${porciento(f.solucionados, f.llegaron)}`,
            String(f.abiertos)
          ])
        }))
      })
      // null: se cancelo la ventana de guardar
      if (!ruta) return
      message.success({
        content: (
          <>
            Informe guardado.{' '}
            <Button type="link" size="small" onClick={() => window.api.abrirArchivo(ruta)}>
              Abrir
            </Button>
          </>
        ),
        duration: 8
      })
    } catch (err) {
      message.error(`No se pudo guardar el informe: ${limpiarError(err)}`)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Card
      title={<TituloWidget icono={<BarChartOutlined />}>{tituloInforme}</TituloWidget>}
      extra={
        <Space>
          <DatePicker
            picker={unidad === 'mes' ? 'month' : 'quarter'}
            value={elegido}
            onChange={(fecha) => fecha && setElegido(fecha)}
            allowClear={false}
            // Nada del futuro: ni el mes siguiente ni el trimestre siguiente
            disabledDate={(fecha) =>
              unidad === 'mes' ? fecha.isAfter(hoy, 'month') : fecha.isAfter(rangoTrimestre(hoy)[1])
            }
            format={(fecha) =>
              unidad === 'mes'
                ? fecha.format('MMMM YYYY')
                : `${Math.floor(fecha.month() / 3) + 1}.º trimestre ${fecha.year()}`
            }
            style={{ width: 200 }}
          />

          <BotonConAyuda
            ayuda={
              'Guarda en PDF el informe del mes o trimestre elegido, con sus cantidades y cuadros, para revisarlo o imprimirlo.'
            }
            type="primary"
            icon={<FilePdfOutlined />}
            loading={guardando}
            disabled={tickets === null || sinTickets}
            onClick={descargar}
          >
            Exportar PDF
          </BotonConAyuda>
        </Space>
      }
    >
      <Space direction="vertical" size={20} style={{ width: '100%' }}>
        {error && <Alert type="error" showIcon title={error} />}
        <SelectorReparto
          valor={reparto.valor}
          cambiar={reparto.cambiar}
          siglas={(tickets ?? []).map((t) => t.sigla)}
        />
        <Typography.Text type="secondary">
          Tickets registrados en {nombrePeriodo}
          {deReparto}.
        </Typography.Text>

        <Row gutter={[16, 16]}>
          {tarjetas.map((c) => (
            <Col key={c.titulo} xs={12} md={8} xl={{ flex: '20%' }}>
              <Card
                size="small"
                className="widget widget-cifra"
                loading={tickets === null}
                style={{ '--widget': c.color } as React.CSSProperties}
              >
                <div className="widget-titulo">
                  <span className="widget-icono">{c.icono}</span>
                  <EtiquetaConAyuda ayuda={c.ayuda}>{c.titulo}</EtiquetaConAyuda>
                </div>
                <Statistic value={c.valor} suffix={c.sufijo} />
              </Card>
            </Col>
          ))}
        </Row>

        {sinTickets && (
          <Card className="widget" size="small">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <>
                  No hay tickets registrados en {nombrePeriodo}
                  {deReparto}.
                  <br />
                  Elija otro {unidad === 'mes' ? 'mes' : 'trimestre'} arriba para ver su informe.
                </>
              }
            />
          </Card>
        )}

        {/* Pasteles con los porcentajes */}
        {tickets !== null && !sinTickets && <PastelesReporte tickets={lista} />}

        {!sinTickets &&
          tablas.map((t) => (
            <Card
              key={t.titulo}
              className="widget"
              size="small"
              title={
                <span className="widget-titulo">
                  <span className="widget-icono">
                    {t.columna === 'Técnico' ? <UserOutlined /> : <AppstoreOutlined />}
                  </span>
                  {t.titulo}
                </span>
              }
            >
              <Table
                className="widget-tabla"
                size="small"
                rowKey="nombre"
                pagination={false}
                loading={tickets === null}
                dataSource={t.filas}
                columns={columnasGrupo(t.columna)}
              />
            </Card>
          ))}
      </Space>
    </Card>
  )
}

export default InformePeriodo
