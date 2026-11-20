import { useCallback, useEffect, useState } from 'react'
import { Alert, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import OrdenConsulta from './OrdenConsulta'
import type { TicketConsulta } from '../../../shared/tipos'
import { fechaHora, limpiarError, numeroTicket, soloFecha } from '../utils/formato'
import { FileTextOutlined } from '@ant-design/icons'
import BotonOpcion from './BotonOpcion'

interface Props {
  // Avisa cuantos hay, para el numero del boton "Ya devueltos"
  alContar?: (total: number) => void
}

// "Ya devueltos" de Equipos por devolver: los equipos que pasaron la semana y ya se entregaron,
// con cuando y a quien. Asi no desaparecen de la pantalla al devolverlos y se puede responder
// "¿donde esta mi equipo?" (pedido de Christopher, 2026-11-02). Solo lectura.
function EquiposDevueltos({ alContar }: Props): React.JSX.Element {
  const [lista, setLista] = useState<TicketConsulta[] | null>(null)
  const [error, setError] = useState('')
  const [abierto, setAbierto] = useState<TicketConsulta | null>(null)

  const cargar = useCallback(async (): Promise<void> => {
    try {
      const datos = await window.api.equiposDevueltos()
      setLista(datos)
      alContar?.(datos.length)
      setError('')
    } catch (err) {
      setError(`No se pudo cargar la lista: ${limpiarError(err)}`)
    }
  }, [alContar])

  useEffect(() => {
    void Promise.resolve().then(cargar)
    return window.api.alCambiarTickets(() => {
      void cargar()
    })
  }, [cargar])

  if (abierto) {
    return (
      <OrdenConsulta
        ticket={abierto}
        alCerrar={() => setAbierto(null)}
        textoVolver="Volver a los devueltos"
      />
    )
  }

  const columnas: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 110,
      render: (_: number, t) => <b>{numeroTicket(t)}</b>
    },
    {
      title: 'Fecha',
      dataIndex: 'creadoEn',
      width: 100,
      render: (f: string) => soloFecha(f)
    },
    { title: 'Solicitante', dataIndex: 'solicitante', ellipsis: true },
    { title: 'Reparto', dataIndex: 'reparto', width: 160, ellipsis: true },
    {
      title: 'Estado',
      width: 160,
      render: () => (
        <>
          <Tag>ARCHIVADO</Tag>
          <Tag color="green">Equipo devuelto</Tag>
        </>
      )
    },
    {
      title: 'Devuelto el',
      dataIndex: 'equipoDevueltoEn',
      width: 160,
      render: (f: string | null) => (f ? fechaHora(f) : '-')
    },
    {
      title: 'Se lo llevó',
      dataIndex: 'equipoRetiradoPor',
      width: 200,
      ellipsis: true,
      render: (nombre: string | null) => nombre || '-'
    },
    {
      title: 'Opciones',
      key: 'opciones',
      width: 100,
      align: 'center' as const,
      render: (_: unknown, t: TicketConsulta) => (
        <BotonOpcion
          tipo="ver"
          titulo="Ver la orden de trabajo"
          icono={<FileTextOutlined />}
          onClick={() => setAbierto(t)}
        />
      )
    }
  ]

  return (
    <>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <Table
        rowKey="id"
        size="middle"
        loading={lista === null && !error}
        dataSource={lista ?? []}
        columns={columnas}
        pagination={{ pageSize: 15, hideOnSinglePage: true }}
        tableLayout="fixed"
        scroll={{ x: 900 }}
        locale={{ emptyText: 'Todavía no se ha devuelto ningún equipo.' }}
      />
    </>
  )
}

export default EquiposDevueltos
