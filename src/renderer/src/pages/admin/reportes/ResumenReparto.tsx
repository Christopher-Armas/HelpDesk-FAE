import BotonConAyuda from '../../../components/BotonConAyuda'
import { useEffect, useState } from 'react'
import { Alert, App as AntApp, Card, DatePicker, Modal, Space, Table, Tag, Typography } from 'antd'
import { ApartmentOutlined, FilePdfOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { ESTADOS, type TicketConsulta } from '../../../../../shared/tipos'
import { colorEstado, limpiarError, numeroTicket, soloFecha } from '../../../utils/formato'
import TituloWidget from '../../../components/TituloWidget'

// Resumen por reparto (2026-11-30, para auditorias): de los tickets registrados en un rango de
// fechas, una fila por reparto del N.o (sigla) con cuantos hay en cada estado. Se descarga en PDF.

const COLUMNAS: [string, number | null][] = [
  ['Recibidos', null],
  ['Esperando atención', ESTADOS.PENDIENTE],
  ['Siendo atendidos', ESTADOS.EN_PROCESO],
  ['En espera', ESTADOS.EN_ESPERA],
  ['Archivados', ESTADOS.ARCHIVADO],
  ['Solucionados', ESTADOS.SOLUCIONADO],
  ['No solucionados', ESTADOS.NO_SOLUCIONADO],
  ['Anulados', ESTADOS.ANULADO]
]

interface Fila {
  sigla: string
  cuentas: number[]
}

// Los tickets de una celda: de un reparto (o de todos, en TOTAL) y de una columna
function deCelda(lista: TicketConsulta[], sigla: string | null, col: number): TicketConsulta[] {
  const estado = COLUMNAS[col][1]
  return lista.filter(
    (t) => (sigla === null || t.sigla === sigla) && (estado === null || t.estadoId === estado)
  )
}

function contar(lista: TicketConsulta[]): number[] {
  return COLUMNAS.map(([, estado]) =>
    estado === null ? lista.length : lista.filter((t) => t.estadoId === estado).length
  )
}

function ResumenReparto(): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [rango, setRango] = useState<[Dayjs, Dayjs]>([dayjs().startOf('month'), dayjs()])
  const [tickets, setTickets] = useState<TicketConsulta[] | null>(null)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  // Pulido (auditoria): al pulsar una cifra se ven esos tickets en una ventana
  const [celda, setCelda] = useState<{ sigla: string | null; col: number } | null>(null)

  const desdeIso = rango[0].startOf('day').toISOString()
  const hastaIso = rango[1].add(1, 'day').startOf('day').toISOString()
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
        .catch((err) => vigente && setError(`No se pudo cargar: ${limpiarError(err)}`))
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [desdeIso, hastaIso])

  const lista = tickets ?? []
  const filas: Fila[] = [...new Set(lista.map((t) => t.sigla))]
    .sort()
    .map((sigla) => ({ sigla, cuentas: contar(lista.filter((t) => t.sigla === sigla)) }))
  const total = contar(lista)
  const cifra = (n: number, sigla: string | null, col: number): React.ReactNode =>
    n === 0 ? (
      n
    ) : (
      <BotonConAyuda
        ayuda="Abre el detalle de los tickets que forman esta cifra del reparto."
        type="link"
        size="small"
        onClick={() => setCelda({ sigla, col })}
      >
        {n}
      </BotonConAyuda>
    )
  const delaCelda = celda ? deCelda(lista, celda.sigla, celda.col) : []
  const periodo = `del ${rango[0].format('DD/MM/YYYY')} al ${rango[1].format('DD/MM/YYYY')}`

  async function descargar(): Promise<void> {
    setGuardando(true)
    try {
      const ruta = await window.api.informePdf({
        titulo: 'Resumen por reparto',
        periodo,
        cifras: [
          { titulo: 'Repartos', valor: String(filas.length) },
          { titulo: 'Tickets recibidos', valor: String(total[0]) }
        ],
        tablas: [
          {
            titulo: 'Tickets por reparto y estado',
            columnas: ['Reparto', ...COLUMNAS.map(([t]) => t)],
            filas: [
              ...filas.map((f) => [f.sigla, ...f.cuentas.map(String)]),
              ['TOTAL', ...total.map(String)]
            ]
          }
        ]
      })
      if (ruta) message.success('Resumen guardado')
    } catch (err) {
      message.error(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Card
      title={
        <TituloWidget
          icono={<ApartmentOutlined />}
          ayuda="Tickets registrados en las fechas elegidas, por el reparto de su número (por ejemplo ESMA-001), con cuántos hay en cada estado. Pulse una cifra para ver esos tickets."
        >
          Resumen por reparto
        </TituloWidget>
      }
      extra={
        <Space wrap>
          <DatePicker.RangePicker
            value={rango}
            format="DD/MM/YYYY"
            allowClear={false}
            disabledDate={(d) => d.isAfter(dayjs(), 'day')}
            onChange={(v) => v?.[0] && v[1] && setRango([v[0], v[1]])}
          />

          <BotonConAyuda
            ayuda={
              'Guarda un PDF con las cantidades de tickets por reparto y estado dentro de las fechas seleccionadas.'
            }
            type="primary"
            icon={<FilePdfOutlined />}
            loading={guardando}
            disabled={tickets === null || lista.length === 0}
            onClick={descargar}
          >
            Exportar PDF
          </BotonConAyuda>
        </Space>
      }
    >
      <Typography.Paragraph type="secondary">Tickets {periodo}.</Typography.Paragraph>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 12 }} />}
      <Table<Fila>
        rowKey="sigla"
        size="middle"
        loading={tickets === null && !error}
        dataSource={filas}
        pagination={false}
        scroll={{ x: 900 }}
        columns={[
          { title: 'Reparto', dataIndex: 'sigla', fixed: 'left', width: 110 },
          ...COLUMNAS.map(([titulo], i) => ({
            title: titulo,
            key: titulo,
            align: 'center' as const,
            render: (_: unknown, f: Fila) => cifra(f.cuentas[i], f.sigla, i)
          }))
        ]}
        summary={() =>
          filas.length > 0 && (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0}>
                <b>TOTAL</b>
              </Table.Summary.Cell>
              {total.map((n, i) => (
                <Table.Summary.Cell key={i} index={i + 1} align="center">
                  <b>{cifra(n, null, i)}</b>
                </Table.Summary.Cell>
              ))}
            </Table.Summary.Row>
          )
        }
        locale={{ emptyText: 'No hay tickets en esas fechas.' }}
      />
      <Modal
        open={celda !== null}
        title={
          celda &&
          `${celda.sigla ?? 'Todos los repartos'} · ${COLUMNAS[celda.col][0]} (${delaCelda.length})`
        }
        footer={null}
        width={820}
        onCancel={() => setCelda(null)}
      >
        <Table<TicketConsulta>
          rowKey="id"
          size="small"
          dataSource={delaCelda}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          columns={[
            { title: 'N.º', key: 'n', width: 110, render: (_, t) => <b>{numeroTicket(t)}</b> },
            {
              title: 'Fecha',
              dataIndex: 'creadoEn',
              width: 100,
              render: (f: string) => soloFecha(f)
            },
            { title: 'Solicitante', dataIndex: 'solicitante', ellipsis: true },
            {
              title: 'Estado',
              dataIndex: 'estado',
              width: 170,
              render: (e: string) => <Tag color={colorEstado(e)}>{e}</Tag>
            }
          ]}
        />
      </Modal>
    </Card>
  )
}

export default ResumenReparto
