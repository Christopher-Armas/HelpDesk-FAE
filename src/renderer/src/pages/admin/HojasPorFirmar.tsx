import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Card, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import OrdenConsulta from '../../components/OrdenConsulta'
import type { TicketConsulta } from '../../../../shared/tipos'
import { colorEstado, limpiarError, numeroTicket, soloFecha } from '../../utils/formato'
import LineaEquipo from '../../components/LineaEquipo'

// Hojas por firmar (migración 027, 2026-11-02): los tickets cerrados que todavía no tienen la hoja
// de trabajo firmada con FirmaEC. Al abrir uno, abajo de la orden está "Adjuntar hoja firmada".
// Cuenta desde el día en que se instaló esta opción (hojas_firmadas_desde): los tickets cerrados
// antes no se piden. Del más viejo al más nuevo, para que no se quede ninguno atrás.
function HojasPorFirmar(): React.JSX.Element {
  const [lista, setLista] = useState<TicketConsulta[] | null>(null)
  const [error, setError] = useState('')
  const [abierto, setAbierto] = useState<TicketConsulta | null>(null)

  const cargar = useCallback(async (): Promise<void> => {
    try {
      setLista(await window.api.hojasPorFirmar())
      setError('')
    } catch (err) {
      setError(`No se pudo cargar la lista: ${limpiarError(err)}`)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(cargar)
    return window.api.alCambiarTickets(() => {
      cargar()
    })
  }, [cargar])

  if (abierto) {
    return (
      <OrdenConsulta
        ticket={abierto}
        alCerrar={() => {
          setAbierto(null)
          cargar()
        }}
        textoVolver="Volver a hojas por firmar"
      />
    )
  }

  const columnas: ColumnsType<TicketConsulta> = [
    { title: 'N.º', dataIndex: 'id', width: 70, render: (id: number) => <b>{numeroTicket(id)}</b> },
    {
      title: 'Fecha de registro',
      dataIndex: 'creadoEn',
      width: 140,
      render: (f: string) => soloFecha(f)
    },
    { title: 'Solicitante', dataIndex: 'solicitante', ellipsis: true },
    { title: 'Reparto', dataIndex: 'reparto', width: 180, ellipsis: true },
    {
      title: 'Estado',
      dataIndex: 'estado',
      width: 150,
      // Debajo, dónde está el equipo (para no confundir "sin equipo" con "ya se lo llevó")
      render: (estado: string, t: TicketConsulta) => (
        <>
          <Tag color={colorEstado(estado)}>{estado}</Tag>
          <LineaEquipo ticket={t} />
        </>
      )
    },
    {
      title: 'Días desde el registro',
      key: 'dias',
      width: 170,
      render: (_: unknown, t: TicketConsulta) => dayjs().diff(dayjs(t.creadoEn), 'day')
    },
    {
      title: '',
      key: 'ver',
      width: 140,
      render: (_: unknown, t: TicketConsulta) => (
        <Button type="link" onClick={() => setAbierto(t)}>
          Adjuntar hoja
        </Button>
      )
    }
  ]

  return (
    <Card title="Hojas por firmar">
      <p style={{ marginTop: 0 }}>
        Tickets cerrados que todavía no tienen la hoja de trabajo firmada por el usuario. Cuando el
        usuario la devuelva firmada con FirmaEC, ábralo y adjunte el PDF.
      </p>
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
        locale={{ emptyText: 'No hay hojas pendientes de firma.' }}
      />
    </Card>
  )
}

export default HojasPorFirmar
