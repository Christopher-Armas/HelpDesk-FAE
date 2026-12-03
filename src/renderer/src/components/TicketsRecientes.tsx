import { useEffect, useState } from 'react'
import { Card, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { ClockCircleOutlined, EditOutlined, FileTextOutlined } from '@ant-design/icons'
import type { TicketConsulta } from '../../../shared/tipos'
import { colorEstado, fechaHora, numeroTicket } from '../utils/formato'
import TituloWidget from './TituloWidget'
import BotonOpcion from './BotonOpcion'
import SelectorReparto, { TituloGrupo } from './SelectorReparto'
import { filtrarReparto, gruposReparto, useRepartoVista } from '../utils/repartoVista'

// Los 10 ultimos tickets registrados, para abrir uno sin escribir la cedula ("como
// una ayuda" en Consulta y Modificacion). Se ve mientras no se busco a nadie.
// Se vuelve a pedir cuando cualquier PC registra o cambia un ticket.
function TicketsRecientes({
  accion,
  alElegir
}: {
  // Que hace el boton de cada fila: ver la orden (Consulta) o modificarla (Modificacion)
  accion: 'ver' | 'modificar'
  alElegir: (ticket: TicketConsulta) => void
}): React.JSX.Element {
  const [tickets, setTickets] = useState<TicketConsulta[] | null>(null)
  // Por reparto (2026-11-30): "todos" los agrupa; se puede elegir uno
  const vista = useRepartoVista()

  useEffect(() => {
    let vigente = true
    const cargar = (): void => {
      window.api
        .ticketsRecientes()
        .then((lista) => vigente && setTickets(lista))
        .catch(() => vigente && setTickets([]))
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [])

  const columnas: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 110,
      render: (_: number, t) => <b>{numeroTicket(t)}</b>
    },
    { title: 'Fecha', dataIndex: 'creadoEn', width: 140, render: (f: string) => fechaHora(f) },
    { title: 'Solicitante', dataIndex: 'solicitante', ellipsis: true },
    {
      title: 'Estado',
      dataIndex: 'estado',
      width: 170,
      render: (e: string) => <Tag color={colorEstado(e)}>{e}</Tag>
    },
    { title: 'Problema', dataIndex: 'descripcion', ellipsis: true },
    {
      title: 'Acciones',
      key: 'opciones',
      width: 100,
      align: 'center',
      render: (_: unknown, t) =>
        accion === 'ver' ? (
          <BotonOpcion
            tipo="ver"
            titulo={`Ver la orden ${numeroTicket(t)}`}
            icono={<FileTextOutlined />}
            onClick={() => alElegir(t)}
          />
        ) : (
          <BotonOpcion
            tipo="editar"
            titulo={`Modificar la orden ${numeroTicket(t)}`}
            icono={<EditOutlined />}
            onClick={() => alElegir(t)}
          />
        )
    }
  ]

  return (
    <Card
      type="inner"
      size="small"
      className="recuadro"
      title={<TituloWidget icono={<ClockCircleOutlined />}>Tickets recientes</TituloWidget>}
    >
      <SelectorReparto
        valor={vista.valor}
        cambiar={vista.cambiar}
        siglas={(tickets ?? []).map((t) => t.sigla)}
      />
      {gruposReparto(filtrarReparto(tickets ?? [], vista.valor), vista.valor, vista.propio).map(
        (g) => (
          <div key={g.sigla ?? 'uno'} style={{ marginBottom: g.sigla ? 20 : 0 }}>
            <TituloGrupo sigla={g.sigla} cantidad={g.filas.length} />
            <Table<TicketConsulta>
              rowKey="id"
              size="small"
              loading={tickets === null}
              dataSource={g.filas}
              columns={columnas}
              pagination={false}
              onRow={(t) => ({ onDoubleClick: () => alElegir(t) })}
              locale={{ emptyText: 'Todavía no hay tickets registrados.' }}
            />
          </div>
        )
      )}
    </Card>
  )
}

export default TicketsRecientes
