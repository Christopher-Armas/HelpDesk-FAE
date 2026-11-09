import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Input,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Timeline,
  Tooltip
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { DesktopOutlined, FileTextOutlined } from '@ant-design/icons'
import type {
  Equipo,
  EventoEquipo,
  ItemEscalafon,
  TicketConsulta
} from '../../../../../shared/tipos'
import OrdenConsulta from '../../../components/OrdenConsulta'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../../utils/formato'

// Consulta de equipos (Control de equipos, migración 033): se busca por ID EQUIPO, serial, MAC, IP,
// cédula o nombre del responsable. Al abrir un equipo se ven sus datos, sus tickets (los que
// anotaron ese mismo código en Altas) y su historial. Solo lee.

const oGuion = (t: string | null): string => t || '-'

const NOMBRE_DATO: Record<string, string> = {
  serial: 'Serial',
  marca: 'Marca',
  modelo: 'Modelo',
  nombre: 'Nombre',
  mac: 'MAC',
  ip: 'IP',
  sistema: 'Sistema operativo',
  almacenamiento: 'Almacenamiento',
  procesador: 'Procesador',
  memoria: 'Memoria',
  ubicacion: 'Ubicación',
  area: 'Área',
  responsable_texto: 'Responsable en el archivo',
  responsable_cedula: 'Cédula del responsable',
  reparto: 'Reparto',
  estado: 'Estado'
}

function FichaEquipo({
  equipo,
  alCerrar
}: {
  equipo: Equipo
  alCerrar: () => void
}): React.JSX.Element {
  const [tickets, setTickets] = useState<TicketConsulta[] | null>(null)
  const [historial, setHistorial] = useState<EventoEquipo[] | null>(null)
  const [abierto, setAbierto] = useState<TicketConsulta | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      window.api.ticketsDeEquipo(equipo.codigo),
      window.api.historialEquipo(equipo.codigo)
    ])
      .then(([t, h]) => {
        setTickets(t)
        setHistorial(h)
      })
      .catch((err) => setError(limpiarError(err)))
  }, [equipo.codigo])

  if (abierto) {
    return (
      <OrdenConsulta
        ticket={abierto}
        alCerrar={() => setAbierto(null)}
        textoVolver={`Volver al equipo ${equipo.codigo}`}
      />
    )
  }

  const columnasTickets: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 110,
      render: (_: number, t) => <b>{numeroTicket(t)}</b>
    },
    { title: 'Fecha', dataIndex: 'creadoEn', width: 140, render: (f: string) => fechaHora(f) },
    {
      title: 'Estado',
      dataIndex: 'estado',
      width: 150,
      render: (e: string) => <Tag color={colorEstado(e)}>{e}</Tag>
    },
    { title: 'Solicitante', dataIndex: 'solicitante' },
    { title: 'Problema', dataIndex: 'descripcion', ellipsis: true },
    {
      title: 'Opciones',
      key: 'opciones',
      width: 100,
      align: 'center',
      render: (_: unknown, t) => (
        <Tooltip title="Ver la orden de trabajo">
          <Button
            className="boton-opcion opcion-ver"
            type="text"
            icon={<FileTextOutlined />}
            aria-label={`Ver la orden ${numeroTicket(t)}`}
            onClick={() => setAbierto(t)}
          />
        </Tooltip>
      )
    }
  ]

  return (
    <Card
      title={`Equipo ${equipo.codigo}`}
      extra={<Button onClick={alCerrar}>Volver a la lista</Button>}
    >
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <Descriptions size="small" bordered column={2} style={{ marginBottom: 16 }}>
        <Descriptions.Item label="Responsable" span={2}>
          {equipo.responsable ? (
            `${equipo.responsable} (C.I. ${equipo.responsableCedula})`
          ) : (
            <Tag color="gold">Sin responsable</Tag>
          )}
          {equipo.responsableTexto &&
            !equipo.responsable &&
            ` En el archivo: ${equipo.responsableTexto}`}
        </Descriptions.Item>
        <Descriptions.Item label="Reparto">{equipo.reparto}</Descriptions.Item>
        <Descriptions.Item label="Estado">
          <Tag color={equipo.estado === 'ACTIVO' ? 'green' : 'red'}>{equipo.estado}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Ubicación">{oGuion(equipo.ubicacion)}</Descriptions.Item>
        <Descriptions.Item label="Área">{oGuion(equipo.area)}</Descriptions.Item>
        <Descriptions.Item label="Marca">{oGuion(equipo.marca)}</Descriptions.Item>
        <Descriptions.Item label="Modelo">{oGuion(equipo.modelo)}</Descriptions.Item>
        <Descriptions.Item label="Serial">{oGuion(equipo.serial)}</Descriptions.Item>
        <Descriptions.Item label="Nombre">{oGuion(equipo.nombre)}</Descriptions.Item>
        <Descriptions.Item label="MAC">{oGuion(equipo.mac)}</Descriptions.Item>
        <Descriptions.Item label="IP">{oGuion(equipo.ip)}</Descriptions.Item>
        <Descriptions.Item label="Sistema operativo">{oGuion(equipo.sistema)}</Descriptions.Item>
        <Descriptions.Item label="Procesador">{oGuion(equipo.procesador)}</Descriptions.Item>
        <Descriptions.Item label="Memoria">{oGuion(equipo.memoria)}</Descriptions.Item>
        <Descriptions.Item label="Almacenamiento">
          {oGuion(equipo.almacenamiento)}
        </Descriptions.Item>
      </Descriptions>
      <Tabs
        items={[
          {
            key: 'tickets',
            label: `Tickets (${tickets?.length ?? '…'})`,
            children: (
              <Table<TicketConsulta>
                rowKey="id"
                size="small"
                loading={tickets === null && !error}
                dataSource={tickets ?? []}
                columns={columnasTickets}
                pagination={{ pageSize: 20, showSizeChanger: false }}
                locale={{ emptyText: 'Este equipo no tiene tickets con su ID EQUIPO.' }}
              />
            )
          },
          {
            key: 'historial',
            label: 'Historial',
            children: (
              <Timeline
                items={(historial ?? []).map((h) => ({
                  children: (
                    <>
                      <b>{fechaHora(h.fecha)}</b> {h.nota}
                      {h.pc && <span style={{ opacity: 0.6 }}> (PC {h.pc})</span>}
                      {h.cambios &&
                        Object.entries(h.cambios).map(([dato, c]) => (
                          <div key={dato} style={{ fontSize: 12, opacity: 0.8 }}>
                            {NOMBRE_DATO[dato] ?? dato}: de {String(c.antes ?? '(vacío)')} a{' '}
                            {String(c.despues ?? '(vacío)')}
                          </div>
                        ))}
                    </>
                  )
                }))}
              />
            )
          }
        ]}
      />
    </Card>
  )
}

function ConsultaEquipos(): React.JSX.Element {
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [repartoId, setRepartoId] = useState<number | null>(null)
  const [texto, setTexto] = useState('')
  const [equipos, setEquipos] = useState<Equipo[] | null>(null)
  const [cargando, setCargando] = useState(false)
  const [abierto, setAbierto] = useState<Equipo | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api
      .listarRepartos()
      .then(setRepartos)
      .catch(() => {})
  }, [])

  async function buscar(valor = texto): Promise<void> {
    setCargando(true)
    setError('')
    try {
      setEquipos(await window.api.buscarEquipos(valor, repartoId))
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setCargando(false)
    }
  }

  if (abierto) return <FichaEquipo equipo={abierto} alCerrar={() => setAbierto(null)} />

  const columnas: ColumnsType<Equipo> = [
    { title: 'ID EQUIPO', dataIndex: 'codigo', width: 150 },
    {
      title: 'Equipo',
      key: 'equipo',
      render: (_: unknown, e) => [e.marca, e.modelo].filter(Boolean).join(' ') || '-'
    },
    { title: 'Serial', dataIndex: 'serial', render: oGuion },
    { title: 'Reparto', dataIndex: 'reparto', width: 120 },
    {
      title: 'Responsable',
      key: 'responsable',
      render: (_: unknown, e) => e.responsable ?? <Tag color="gold">Sin responsable</Tag>
    },
    {
      title: 'Estado',
      dataIndex: 'estado',
      width: 90,
      render: (s: string) => <Tag color={s === 'ACTIVO' ? 'green' : 'red'}>{s}</Tag>
    },
    {
      title: 'Opciones',
      key: 'opciones',
      width: 100,
      align: 'center',
      render: (_: unknown, e) => (
        <Tooltip title="Ver el equipo y sus tickets">
          <Button
            className="boton-opcion opcion-equipo"
            type="text"
            icon={<DesktopOutlined />}
            aria-label={`Ver el equipo ${e.codigo}`}
            onClick={() => setAbierto(e)}
          />
        </Tooltip>
      )
    }
  ]

  // Mismo estilo que Consulta de tickets (ideas de Dennis, 2026-11-09): recuadros "Filtros de
  // búsqueda" y "Resultados", columna "Opciones" con iconos
  return (
    <Card title="Consulta de equipos">
      <Card type="inner" size="small" title="Filtros de búsqueda" className="recuadro">
        <Space wrap style={{ width: '100%', justifyContent: 'center' }}>
          <Input.Search
            allowClear
            enterButton="Buscar"
            placeholder="ID EQUIPO, serial, MAC, IP, cédula o nombre"
            style={{ width: 380 }}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onSearch={(v) => buscar(v)}
            loading={cargando}
          />
          <Select
            allowClear
            showSearch
            placeholder="Todos los repartos"
            style={{ width: 220 }}
            optionFilterProp="label"
            value={repartoId ?? undefined}
            onChange={(v) => setRepartoId(v ?? null)}
            options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
          />
        </Space>
        {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
      </Card>
      {equipos && (
        <Card
          type="inner"
          size="small"
          title={`Resultados (${equipos.length}${equipos.length === 300 ? ', se muestran los 300 más recientes' : ''})`}
          className="recuadro"
        >
          <Table<Equipo>
            rowKey="codigo"
            size="small"
            loading={cargando}
            dataSource={equipos}
            columns={columnas}
            pagination={{ pageSize: 20, showSizeChanger: false }}
            locale={{ emptyText: 'No se encontraron equipos.' }}
          />
        </Card>
      )}
    </Card>
  )
}

export default ConsultaEquipos
