import { useCallback, useEffect, useState } from 'react'
import { Alert, Badge, Button, Card, Space, Table, Tabs, Tag, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import PanelTicket from '../../components/PanelTicket'
import { ESTADOS, type BandejaAtencion, type TicketAtencion } from '../../../../shared/tipos'
import {
  colorEstado,
  fechaHora,
  limpiarError,
  numeroTicket,
  semaforo,
  soloFecha
} from '../../utils/formato'

// Cada cuánto se recarga la lista, además de con cada aviso de cambio
const RECARGAR_MS = 2 * 60 * 1000

// "Todos": todos los tickets abiertos con su estado. Los cerrados (solucionados o dados de baja)
// no están aquí: se ven en Consulta.
const pestanas: { key: string; titulo: string; estado: number | null }[] = [
  { key: 'todos', titulo: 'Todos', estado: null },
  { key: 'pendientes', titulo: 'Pendientes', estado: ESTADOS.PENDIENTE },
  { key: 'proceso', titulo: 'En proceso', estado: ESTADOS.EN_PROCESO },
  { key: 'espera', titulo: 'En espera', estado: ESTADOS.EN_ESPERA },
  { key: 'devolver', titulo: 'Equipos por devolver', estado: ESTADOS.ARCHIVADO }
]

// Atención de incidencias: la bandeja del técnico, con una pestaña por estado.
// Mismo estilo que Modificación (pantalla de Rosa): lista en una tarjeta con "Atender" en cada fila,
// y la orden de trabajo se abre en lugar de la lista, con "Volver a la lista".
// La lista se actualiza sola cuando cualquier PC registra o cambia un ticket.
interface Props {
  // Ticket que se abre directo (al hacer clic en un aviso de la campana)
  ticketInicial?: number
}

function Atencion({ ticketInicial }: Props): React.JSX.Element {
  // Los mensajes viven aquí para que se vean aunque la orden se cierre (por ejemplo, al solucionar)
  const [aviso, contextoAviso] = message.useMessage()
  const [bandeja, setBandeja] = useState<BandejaAtencion | null>(null)
  const [error, setError] = useState('')
  const [pestana, setPestana] = useState<string>('todos')
  const [seleccionado, setSeleccionado] = useState<number | null>(ticketInicial ?? null)

  const cargar = useCallback(async (): Promise<void> => {
    try {
      setBandeja(await window.api.bandejaAtencion())
      setError('')
    } catch (err) {
      setError(`No se pudo cargar la lista: ${limpiarError(err)}`)
    }
  }, [])

  // Al abrir carga la lista. Después, con cada aviso de cambio y cada 2 minutos (para que los días
  // del plazo se actualicen). El archivado de los vencidos lo hace el proceso principal (automatico.ts).
  useEffect(() => {
    // La primera carga va en una promesa: React no quiere cambios de estado directos en el efecto
    Promise.resolve().then(cargar)
    const intervalo = setInterval(cargar, RECARGAR_MS)
    const dejarDeEscuchar = window.api.alCambiarTickets(() => {
      cargar()
    })
    return () => {
      clearInterval(intervalo)
      dejarDeEscuchar()
    }
  }, [cargar])

  const tickets = bandeja?.tickets ?? []
  const diasEspera = bandeja?.diasEspera ?? 7
  const ticketAbierto = tickets.find((t) => t.id === seleccionado) ?? null

  // La tabla siempre cabe en el ancho de la pantalla: los textos largos se cortan con "…"
  // y al pasar el mouse se ve el texto completo.
  const columnasBase: ColumnsType<TicketAtencion> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 60,
      render: (id: number) => <b>{numeroTicket(id)}</b>
    },
    {
      // Fecha en que se registró el ticket en Altas (sin la hora)
      title: 'Fecha',
      dataIndex: 'creadoEn',
      width: 100,
      render: (f: string) => soloFecha(f)
    },
    { title: 'Solicitante', dataIndex: 'solicitante', ellipsis: true },
    { title: 'Cédula', dataIndex: 'cedula', width: 110 },
    { title: 'Reparto', dataIndex: 'reparto', width: 100, ellipsis: true },
    { title: 'Teléfono', dataIndex: 'telefono', width: 105 },
    { title: 'Problema', dataIndex: 'descripcion', ellipsis: true }
  ]
  const columnaTecnico = { title: 'Técnico', dataIndex: 'tecnico', width: 140, ellipsis: true }

  // Estado con su color; en espera, también el semáforo, y en archivados, el equipo por devolver
  const columnaEstado = {
    title: 'Estado',
    width: 140,
    render: (_: unknown, t: TicketAtencion) => {
      const plazo = semaforo(t, diasEspera)
      return (
        <Space size={4} wrap>
          <Tag color={colorEstado(t.estado)}>{t.estado}</Tag>
          {plazo && (
            <Tag color={plazo.color}>
              Día {plazo.dias} de {diasEspera}
            </Tag>
          )}
          {t.estadoId === ESTADOS.ARCHIVADO && <Tag color="red">Devolver equipo</Tag>}
        </Space>
      )
    }
  }

  // Plazo del equipo en TICs (desde que se recibió). Sin equipo en TICs no hay plazo.
  const columnaPlazo = {
    title: 'Plazo',
    width: 130,
    render: (_: unknown, t: TicketAtencion) => {
      const plazo = semaforo(t, diasEspera)
      return plazo ? (
        <Tag color={plazo.color}>
          Día {plazo.dias} de {diasEspera}
        </Tag>
      ) : (
        <span style={{ color: '#999' }}>Sin equipo</span>
      )
    }
  }

  const columnasPorPestana: Record<string, ColumnsType<TicketAtencion>> = {
    todos: [...columnasBase, columnaEstado, columnaTecnico],
    pendientes: [...columnasBase, columnaPlazo],
    proceso: [...columnasBase, columnaTecnico, columnaPlazo],
    espera: [
      ...columnasBase,
      columnaTecnico,
      { title: 'Motivo', dataIndex: 'motivoEspera', ellipsis: true },
      columnaPlazo
    ],
    devolver: [
      ...columnasBase,
      columnaTecnico,
      {
        title: 'Archivado',
        dataIndex: 'archivadoEn',
        width: 140,
        render: (f: string | null) => (f ? fechaHora(f) : '')
      }
    ]
  }

  // Última columna de todas las pestañas, como "Modificar" en la pantalla de Rosa
  const columnaAtender = {
    title: '',
    key: 'accion',
    width: 90,
    render: (_: unknown, t: TicketAtencion) => (
      <Button type="link" onClick={() => setSeleccionado(t.id)}>
        Atender
      </Button>
    )
  }

  // Orden de trabajo abierta: reemplaza a la lista
  if (ticketAbierto) {
    return (
      <>
        {contextoAviso}
        <PanelTicket
          ticket={ticketAbierto}
          diasEspera={diasEspera}
          alCerrar={() => setSeleccionado(null)}
          alCambiar={cargar}
          aviso={aviso}
        />
      </>
    )
  }

  return (
    <Card title="Atención de incidencias">
      {contextoAviso}
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      <Tabs
        activeKey={pestana}
        onChange={setPestana}
        items={pestanas.map((p) => {
          const lista = p.estado === null ? tickets : tickets.filter((t) => t.estadoId === p.estado)
          return {
            key: p.key,
            label: (
              <Space>
                {p.titulo}
                <Badge
                  count={lista.length}
                  showZero
                  color={p.key === 'devolver' && lista.length > 0 ? 'red' : '#8c8c8c'}
                />
              </Space>
            ),
            children: (
              <Table
                rowKey="id"
                size="middle"
                loading={bandeja === null && !error}
                dataSource={lista}
                columns={[...columnasPorPestana[p.key], columnaAtender]}
                pagination={{ pageSize: 15, hideOnSinglePage: true }}
                tableLayout="fixed"
                // Solo si la ventana es muy angosta aparece la barra; en pantalla completa cabe entera
                scroll={{ x: 1100 }}
                locale={{ emptyText: 'No hay tickets aquí.' }}
              />
            )
          }
        })}
      />
    </Card>
  )
}

export default Atencion
