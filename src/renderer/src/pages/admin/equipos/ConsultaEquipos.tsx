import BotonConAyuda from '../../../components/BotonConAyuda'
import AyudaControl from '../../../components/AyudaControl'
import { useEffect, useState } from 'react'
import {
  Alert,
  Card,
  Descriptions,
  Input,
  Segmented,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Timeline
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { DesktopOutlined, FileTextOutlined, FilterOutlined } from '@ant-design/icons'
import type {
  Equipo,
  EventoEquipo,
  ItemEscalafon,
  TicketConsulta
} from '../../../../../shared/tipos'
import { nombreDeEquipo } from '../../../../../shared/inventario'
import OrdenConsulta from '../../../components/OrdenConsulta'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../../utils/formato'
import TituloWidget from '../../../components/TituloWidget'
import BotonVolver from '../../../components/BotonVolver'

// Consulta de equipos (Control de equipos, migraciones 033 y 035): se busca por codigo del bien,
// serie, MAC, IP, nombre del equipo, cedula o nombre del responsable. Al abrir un equipo se ven sus
// datos, los otros datos que trajo el archivo, sus tickets (los que anotaron su codigo del bien en
// Altas) y su historial. Solo lee. Desde la 035 un equipo puede no tener codigo del bien.

const oGuion = (t: string | null): string => t || '-'

const NOMBRE_DATO: Record<string, string> = {
  codigo: 'Código del bien',
  serial: 'Serie',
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
  responsable_texto: 'Custodio en inventario anterior',
  responsable_cedula: 'Cédula del responsable',
  reparto: 'Reparto',
  estado: 'Estado',
  otros: 'Otros datos'
}

// Un valor del historial en palabras (los otros datos son una lista de titulo y valor)
const valorHistorial = (v: unknown): string =>
  v === null || v === undefined
    ? '(vacío)'
    : typeof v === 'object'
      ? Object.entries(v as Record<string, unknown>)
          .map(([k, x]) => `${k}: ${String(x)}`)
          .join(', ')
      : String(v)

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
    Promise.all([window.api.ticketsDeEquipo(equipo.id), window.api.historialEquipo(equipo.id)])
      .then(([t, h]) => {
        setTickets(t)
        setHistorial(h)
      })
      .catch((err) => setError(limpiarError(err)))
  }, [equipo.id])

  if (abierto) {
    return (
      <OrdenConsulta
        ticket={abierto}
        alCerrar={() => setAbierto(null)}
        textoVolver={`Volver al equipo ${nombreDeEquipo(equipo)}`}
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
      title: 'Acciones',
      key: 'opciones',
      width: 100,
      align: 'center',
      render: (_: unknown, t) => (
        <BotonConAyuda
          ayuda="Abre la hoja de trabajo de este ticket para consultar sus datos."
          className="boton-opcion opcion-ver"
          type="text"
          icon={<FileTextOutlined />}
          aria-label={`Ver la orden ${numeroTicket(t)}`}
          onClick={() => setAbierto(t)}
        />
      )
    }
  ]

  return (
    <Card
      title={`Equipo ${nombreDeEquipo(equipo)}`}
      extra={<BotonVolver texto="Volver a la lista" onClick={alCerrar} />}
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
        <Descriptions.Item label="Tipo">{oGuion(equipo.tipo)}</Descriptions.Item>
        <Descriptions.Item label="Propiedad">
          {equipo.propiedad === 'PERSONAL' ? <Tag color="orange">PERSONAL</Tag> : 'INSTITUCIONAL'}
        </Descriptions.Item>
        <Descriptions.Item label="Código del bien">{oGuion(equipo.codigo)}</Descriptions.Item>
        <Descriptions.Item label="Serie">{equipo.serial ?? 'No disponible'}</Descriptions.Item>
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
      {equipo.otros && (
        <Descriptions
          title="Otros datos del archivo"
          size="small"
          bordered
          column={2}
          style={{ marginBottom: 16 }}
          items={Object.entries(equipo.otros).map(([titulo, valor]) => ({
            key: titulo,
            label: titulo,
            children: valor
          }))}
        />
      )}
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
                locale={{
                  emptyText: equipo.codigo
                    ? 'Este equipo no tiene tickets con su código del bien.'
                    : 'Sin código del bien no se pueden unir sus tickets.'
                }}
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
                            {NOMBRE_DATO[dato] ?? dato}: de {valorHistorial(c.antes)} a{' '}
                            {valorHistorial(c.despues)}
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

// Filtro del responsable: todos, solo los que tienen la cedula vinculada o los que no
type FiltroResponsable = 'todos' | 'con' | 'sin'

function ConsultaEquipos(): React.JSX.Element {
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [repartoId, setRepartoId] = useState<number | null>(null)
  const [responsable, setResponsable] = useState<FiltroResponsable>('todos')
  const [texto, setTexto] = useState('')
  const [equipos, setEquipos] = useState<Equipo[] | null>(null)
  // Al abrir la pantalla se ven todos los equipos; con el buscador, el reparto o el filtro se
  // vuelven a pedir
  const [cargando, setCargando] = useState(true)
  const [abierto, setAbierto] = useState<Equipo | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api
      .listarRepartos()
      .then(setRepartos)
      .catch(() => {})
    window.api
      .buscarEquipos('', null, null)
      .then(setEquipos)
      .catch((err) => setError(limpiarError(err)))
      .finally(() => setCargando(false))
  }, [])

  async function buscar(
    valor: string,
    reparto: number | null,
    filtro: FiltroResponsable
  ): Promise<void> {
    setCargando(true)
    setError('')
    try {
      setEquipos(await window.api.buscarEquipos(valor, reparto, filtro === 'todos' ? null : filtro))
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setCargando(false)
    }
  }

  if (abierto) return <FichaEquipo equipo={abierto} alCerrar={() => setAbierto(null)} />

  const lista = equipos ?? []
  const conCedula = lista.filter((e) => e.responsableCedula).length

  const columnas: ColumnsType<Equipo> = [
    { title: 'Código del bien', dataIndex: 'codigo', width: 140, render: oGuion },
    {
      title: 'Equipo',
      key: 'equipo',
      render: (_: unknown, e) =>
        [e.nombre, [e.marca, e.modelo].filter(Boolean).join(' ')].filter(Boolean).join(' · ') ||
        nombreDeEquipo(e)
    },
    {
      title: 'Serie',
      dataIndex: 'serial',
      width: 150,
      render: (s: string | null) => s ?? <span style={{ opacity: 0.6 }}>No disponible</span>
    },
    {
      title: 'Directoría',
      key: 'directoria',
      width: 170,
      render: (_: unknown, e) =>
        e.directoria ? (
          [e.directoria, e.seccion].filter(Boolean).join(' / ')
        ) : (
          <span style={{ opacity: 0.6 }}>{e.ubicacion ?? '-'}</span>
        )
    },
    {
      title: 'Responsable',
      key: 'responsable',
      render: (_: unknown, e) =>
        e.responsableCedula ? (
          <>
            {e.responsable} <Tag style={{ marginLeft: 4 }}>C.I. {e.responsableCedula}</Tag>
          </>
        ) : (
          <>
            <Tag color="gold">Sin responsable</Tag>
            {e.responsableTexto && (
              <span style={{ opacity: 0.6, fontSize: 12 }}>{e.responsableTexto}</span>
            )}
          </>
        )
    },
    {
      title: 'Estado',
      dataIndex: 'estado',
      width: 90,
      render: (s: string) => <Tag color={s === 'ACTIVO' ? 'green' : 'red'}>{s}</Tag>
    },
    {
      title: 'Acciones',
      key: 'opciones',
      width: 100,
      align: 'center',
      render: (_: unknown, e) => (
        <BotonConAyuda
          ayuda="Abre la ficha del equipo y los tickets relacionados con sus identificadores."
          className="boton-opcion opcion-equipo"
          type="text"
          icon={<DesktopOutlined />}
          aria-label={`Ver el equipo ${nombreDeEquipo(e)}`}
          onClick={() => setAbierto(e)}
        />
      )
    }
  ]

  // Mismo estilo que Consulta de tickets: recuadros "Filtros de
  // busqueda" y "Resultados", columna "Opciones" con iconos
  return (
    <Card title={<TituloWidget icono={<DesktopOutlined />}>Consulta de equipos</TituloWidget>}>
      <Card
        type="inner"
        size="small"
        title={<TituloWidget icono={<FilterOutlined />}>Filtros de búsqueda</TituloWidget>}
        className="recuadro"
      >
        <Space wrap style={{ width: '100%', justifyContent: 'center' }}>
          <Input.Search
            allowClear
            enterButton="Buscar"
            placeholder="Código, serie, MAC, IP, nombre del equipo, cédula o responsable"
            style={{ width: 420 }}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              // Al borrar el texto con la x vuelve la lista completa
              if (!e.target.value) void buscar('', repartoId, responsable)
            }}
            onSearch={(v) => void buscar(v, repartoId, responsable)}
            loading={cargando}
          />

          <Select
            allowClear
            showSearch
            placeholder="Todos los repartos"
            style={{ width: 200 }}
            optionFilterProp="label"
            value={repartoId ?? undefined}
            onChange={(v) => {
              setRepartoId(v ?? null)
              void buscar(texto, v ?? null, responsable)
            }}
            options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
          />

          <AyudaControl ayuda="Filtra según si el equipo tiene vinculada la cédula de su responsable. No asigna ni cambia responsables.">
            <Segmented<FiltroResponsable>
              value={responsable}
              onChange={(v) => {
                setResponsable(v)
                void buscar(texto, repartoId, v)
              }}
              options={[
                { value: 'todos', label: 'Todos' },
                { value: 'con', label: 'Con cédula vinculada' },
                { value: 'sin', label: 'Sin responsable' }
              ]}
            />
          </AyudaControl>
        </Space>
        {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
      </Card>
      <Card
        type="inner"
        size="small"
        title={
          cargando
            ? 'Resultados'
            : `Resultados (${lista.length} equipos; ${conCedula} con la cédula de su responsable vinculada)`
        }
        className="recuadro"
      >
        <Table<Equipo>
          rowKey="id"
          size="small"
          loading={cargando}
          dataSource={lista}
          columns={columnas}
          pagination={{ pageSize: 50, showSizeChanger: false }}
          locale={{
            emptyText: texto
              ? 'No se encontraron equipos con esa búsqueda.'
              : 'Todavía no hay equipos. Ingréselos en el Panel de equipos o con "Cargar plantilla".'
          }}
        />
      </Card>
    </Card>
  )
}

export default ConsultaEquipos
