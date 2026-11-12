import { useEffect, useState } from 'react'
import {
  Alert,
  App as AntApp,
  Button,
  Card,
  Col,
  DatePicker,
  Row,
  Space,
  Statistic,
  Table,
  Typography
} from 'antd'
import { FilePdfOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { ESTADOS, type TicketConsulta } from '../../../../../shared/tipos'
import { rangoTrimestre } from '../../../utils/fechas'
import { limpiarError } from '../../../utils/formato'
import PastelesReporte from './PastelesReporte'

// Informe del mes y del trimestre (pedido de Christopher, 2026-11-03): no es una lista de tickets
// (eso es Reporte personalizado), son las cifras del periodo para el jefe. Cuenta los tickets
// registrados en el periodo: cuántos llegaron, cuántos se solucionaron, cuántos siguen abiertos,
// por categoría, por técnico y cuánto se tardó en promedio. El trimestre compara sus 3 meses.
// Christopher lo aprobó el 2026-11-03; "Descargar PDF" guarda lo mismo que se ve, para imprimirlo.

type Unidad = 'mes' | 'trimestre'

const ABIERTOS: number[] = [
  ESTADOS.PENDIENTE,
  ESTADOS.EN_PROCESO,
  ESTADOS.EN_ESPERA,
  ESTADOS.ARCHIVADO
]

// Dos tiempos promedio (pedido de Christopher, 2026-11-12: "Tiempo promedio" solo no se
// entendía): desde que se registró hasta que se empezó a atender, y hasta que se solucionó
type Hasta = 'atendidoEn' | 'solucionadoEn'
const horas = (t: TicketConsulta, hasta: Hasta): number | null => {
  const fin = t[hasta]
  return fin ? dayjs(fin).diff(dayjs(t.creadoEn), 'minute') / 60 : null
}

// Promedio en palabras: minutos si es menos de una hora, horas si es menos de un día, si no días
// con un decimal
function promedio(lista: TicketConsulta[], hasta: Hasta): string {
  const valores = lista.map((t) => horas(t, hasta)).filter((h): h is number => h !== null)
  if (valores.length === 0) return 'Sin datos'
  const h = valores.reduce((a, b) => a + b, 0) / valores.length
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`
  if (h < 24) return `${Math.round(h)} h`
  const d = Math.round((h / 24) * 10) / 10
  return `${d.toLocaleString('es-EC')} ${d === 1 ? 'día' : 'días'}`
}

interface Cifras {
  llegaron: number
  solucionados: number
  abiertos: number
  anulados: number
  noSolucionados: number
  hastaAtender: string
  hastaSolucionar: string
}

function cifras(lista: TicketConsulta[]): Cifras {
  const solucionados = lista.filter((t) => t.estadoId === ESTADOS.SOLUCIONADO)
  return {
    llegaron: lista.length,
    solucionados: solucionados.length,
    abiertos: lista.filter((t) => ABIERTOS.includes(t.estadoId)).length,
    anulados: lista.filter((t) => t.estadoId === ESTADOS.ANULADO).length,
    noSolucionados: lista.filter((t) => t.estadoId === ESTADOS.NO_SOLUCIONADO).length,
    hastaAtender: promedio(lista, 'atendidoEn'),
    hastaSolucionar: promedio(solucionados, 'solucionadoEn')
  }
}

// Agrupa por categoría o por técnico, de mayor a menor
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

  const lista = tickets ?? []
  const total = cifras(lista)
  const nombrePeriodo =
    unidad === 'mes'
      ? desde.format('MMMM [de] YYYY')
      : `${Math.floor(desde.month() / 3) + 1}.º trimestre de ${desde.year()} (${desde.format('MMMM')} a ${hasta.format('MMMM')})`

  const columnasGrupo = (titulo: string): object[] => [
    { title: titulo, dataIndex: 'nombre' },
    { title: 'Llegaron', dataIndex: 'llegaron', width: 100, align: 'right' },
    {
      title: 'Solucionados',
      key: 'sol',
      width: 140,
      align: 'right',
      render: (_: unknown, f: Cifras) => `${f.solucionados}${porciento(f.solucionados, f.llegaron)}`
    },
    { title: 'Siguen abiertos', dataIndex: 'abiertos', width: 130, align: 'right' },
    { title: 'Hasta atender', dataIndex: 'hastaAtender', width: 120, align: 'right' },
    { title: 'Hasta solucionar', dataIndex: 'hastaSolucionar', width: 130, align: 'right' }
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
    ...(unidad === 'trimestre' ? [{ titulo: 'Mes a mes', columna: 'Mes', filas: meses }] : []),
    {
      titulo: 'Por categoría',
      columna: 'Categoría',
      filas: agrupar(lista, (t) => t.categoria ?? 'Sin categoría todavía')
    },
    {
      titulo: 'Por técnico',
      columna: 'Técnico',
      filas: agrupar(lista, (t) => t.tecnico ?? 'Sin asignar')
    }
  ]
  // El tiempo promedio lleva sus 2 tiempos en el mismo recuadro, uno en cada línea
  const tiempos: [string, string][] = [
    ['Hasta atender', total.hastaAtender],
    ['Hasta solucionar', total.hastaSolucionar]
  ]
  const tarjetas: { titulo: string; valor: string | number; sufijo?: string }[] = [
    { titulo: 'Llegaron', valor: total.llegaron },
    {
      titulo: 'Solucionados',
      valor: total.solucionados,
      sufijo: porciento(total.solucionados, total.llegaron)
    },
    { titulo: 'Siguen abiertos', valor: total.abiertos },
    { titulo: 'No solucionados', valor: total.noSolucionados },
    { titulo: 'Anulados', valor: total.anulados },
    { titulo: 'Tiempo promedio', valor: tiempos.map(([t, v]) => `${t}: ${v}`).join('\n') }
  ]
  const tituloInforme = unidad === 'mes' ? 'Informe del mes' : 'Informe del trimestre'

  async function descargar(): Promise<void> {
    setGuardando(true)
    try {
      const ruta = await window.api.informePdf({
        titulo: tituloInforme,
        periodo: nombrePeriodo,
        cifras: tarjetas.map((c) => ({ titulo: c.titulo, valor: `${c.valor}${c.sufijo ?? ''}` })),
        tablas: tablas.map((t) => ({
          titulo: t.titulo,
          columnas: [
            t.columna,
            'Llegaron',
            'Solucionados',
            'Siguen abiertos',
            'Hasta atender',
            'Hasta solucionar'
          ],
          filas: t.filas.map((f) => [
            f.nombre,
            String(f.llegaron),
            `${f.solucionados}${porciento(f.solucionados, f.llegaron)}`,
            String(f.abiertos),
            f.hastaAtender,
            f.hastaSolucionar
          ])
        }))
      })
      // null: se canceló la ventana de guardar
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
      title={tituloInforme}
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
          <Button
            type="primary"
            icon={<FilePdfOutlined />}
            loading={guardando}
            disabled={tickets === null}
            onClick={descargar}
          >
            Descargar PDF
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" size={20} style={{ width: '100%' }}>
        {error && <Alert type="error" showIcon title={error} />}
        <Typography.Text type="secondary">
          Tickets registrados en {nombrePeriodo}. Tiempo promedio desde que se registró el ticket:
          hasta que un técnico lo empezó a atender y hasta que quedó solucionado.
        </Typography.Text>

        <Row gutter={[16, 16]}>
          {tarjetas.map((c) => (
            <Col key={c.titulo} xs={12} md={8} xl={4}>
              <Card size="small" loading={tickets === null} style={{ height: '100%' }}>
                {c.titulo === 'Tiempo promedio' ? (
                  <Statistic
                    title={c.titulo}
                    value={c.valor}
                    valueRender={() => (
                      <div className="tiempos-promedio">
                        {tiempos.map(([t, v]) => (
                          <div key={t}>
                            <span>{t}</span>
                            <b>{v}</b>
                          </div>
                        ))}
                      </div>
                    )}
                  />
                ) : (
                  <Statistic title={c.titulo} value={c.valor} suffix={c.sufijo} />
                )}
              </Card>
            </Col>
          ))}
        </Row>

        {/* Pasteles con los porcentajes (Rosa, 2026-11-09) */}
        {tickets !== null && <PastelesReporte tickets={lista} />}

        {tablas.map((t) => (
          <div key={t.titulo}>
            <Typography.Title level={5}>{t.titulo}</Typography.Title>
            <Table
              size="small"
              rowKey="nombre"
              pagination={false}
              loading={tickets === null}
              dataSource={t.filas}
              columns={columnasGrupo(t.columna)}
            />
          </div>
        ))}
      </Space>
    </Card>
  )
}

export default InformePeriodo
