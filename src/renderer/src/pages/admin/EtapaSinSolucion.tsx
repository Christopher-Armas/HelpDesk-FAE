import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Badge, Card, Space, Table, Tabs, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useNavigate } from 'react-router'
import OrdenConsulta from '../../components/OrdenConsulta'
import type { DesdeTicket } from './reportes/InformeTecnico'
import {
  ESTADOS,
  type EtapaSinSolucion as Etapa,
  type TicketConsulta,
  type TicketsDeEtapa
} from '../../../../shared/tipos'
import {
  colorDePlazo,
  cuandoEnPalabras,
  diaDePlazo,
  diasHasta,
  mesDePlazo
} from '../../../../shared/etapas'
import {
  fechaHora,
  limpiarError,
  numeroTicket,
  situacionEquipo,
  soloFecha
} from '../../utils/formato'
import { ClockCircleOutlined, FileTextOutlined, InboxOutlined } from '@ant-design/icons'
import BotonOpcion from '../../components/BotonOpcion'
import SelectorReparto, { TituloGrupo } from '../../components/SelectorReparto'
import { filtrarReparto, gruposReparto, useRepartoVista } from '../../utils/repartoVista'
import TituloWidget from '../../components/TituloWidget'

// Consulta de incidencias (migracion 029): un plazo para
// cada estado de un ticket que no se soluciona.
// - "Incidencias del mes": los EN ESPERA (falta el repuesto), con sus 30 dias. Si no llega, se
//   archivan solos.
// - "Esperando pieza": los ARCHIVADOS, con sus 3 meses para reabrirlos si llega la pieza. Al
//   terminar, la base los cierra como NO SOLUCIONADO; esos quedan en su propia pestana.
// Solo consulta: se atienden en Atencion tecnica (EN ESPERA) o en Modificacion (reabrir).
interface Props {
  etapa: 'espera' | 'archivados'
}

const gris = { fontSize: 12, color: 'var(--ant-color-text-secondary)' }

function Lista({
  etapa,
  alContar,
  alVer
}: {
  etapa: Etapa
  alContar: (total: number) => void
  alVer: (t: TicketConsulta) => void
}): React.JSX.Element {
  const [datos, setDatos] = useState<TicketsDeEtapa | null>(null)
  // Por reparto (2026-11-30): "todos" los agrupa; se puede elegir uno
  const vista = useRepartoVista()
  const [error, setError] = useState('')

  const cargar = useCallback(async (): Promise<void> => {
    try {
      const nuevos = await window.api.ticketsDeEtapa(etapa)
      setDatos(nuevos)
      alContar(nuevos.tickets.length)
      setError('')
    } catch (err) {
      setError(`No se pudo cargar la lista: ${limpiarError(err)}`)
    }
  }, [etapa, alContar])

  useEffect(() => {
    void Promise.resolve().then(cargar)
    return window.api.alCambiarTickets(() => {
      void cargar()
    })
  }, [cargar])

  const diasEspera = datos?.diasEspera ?? 7
  const diasRepuesto = datos?.diasRepuesto ?? 30
  const mesesArchivado = datos?.mesesArchivado ?? 3

  // Fecha de cierre de un NO SOLUCIONADO, como en la base: al cumplir los meses archivado, o al
  // devolver el equipo si fue despues
  function cerradoEl(t: TicketConsulta): string {
    if (!t.archivadoEn) return '-'
    const fin = mesDePlazo(t.archivadoEn, mesesArchivado).fin
    const devuelto = t.equipoDevueltoEn ? new Date(t.equipoDevueltoEn) : fin
    return fechaHora((devuelto > fin ? devuelto : fin).toISOString())
  }

  const columnas: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 110,
      render: (_: number, t) => <b>{numeroTicket(t)}</b>
    },
    { title: 'Fecha', dataIndex: 'creadoEn', width: 100, render: (f: string) => soloFecha(f) },
    { title: 'Solicitante', dataIndex: 'solicitante', ellipsis: true },
    { title: 'Reparto', dataIndex: 'reparto', width: 150, ellipsis: true },
    {
      title: etapa === 'cerrados' ? 'Estado' : 'Plazo',
      width: 290,
      render: (_: unknown, t: TicketConsulta) => {
        if (etapa === 'cerrados') {
          return (
            <Space size={4} wrap>
              <Tag color="volcano">NO SOLUCIONADO</Tag>
              <span style={gris}>el {cerradoEl(t)}</span>
            </Space>
          )
        }
        const desde = etapa === 'espera' ? t.enEsperaDesde : t.archivadoEn
        if (!desde) return '-'
        const paso =
          etapa === 'espera' ? diaDePlazo(desde, diasRepuesto) : mesDePlazo(desde, mesesArchivado)
        return (
          <Space size={4} wrap>
            <Tag color={colorDePlazo(paso)}>
              {etapa === 'espera' ? 'Día' : 'Mes'} {paso.actual} de {paso.total}
            </Tag>
            {/* En palabras (pulido 4): "Se archiva en 18 días", sin restar fechas */}
            <span style={gris} title={soloFecha(paso.fin.toISOString())}>
              {diasHasta(paso.fin) >= 0
                ? `${etapa === 'espera' ? 'Se archiva' : 'Se cierra'} ${cuandoEnPalabras(paso.fin)} (${soloFecha(paso.fin.toISOString())})`
                : `${etapa === 'espera' ? 'Debió archivarse' : 'Debió cerrarse'} ${cuandoEnPalabras(paso.fin)}`}
            </span>
          </Space>
        )
      }
    },
    {
      title: 'Equipo',
      width: 150,
      render: (_: unknown, t: TicketConsulta) => {
        const equipo = situacionEquipo(t, diasEspera)
        // Cuantos dias le quedan al equipo en TICs, o cuanto se paso, en palabras
        const finEquipo =
          t.equipoRecibidoEn && !t.equipoDevueltoEn
            ? new Date(new Date(t.equipoRecibidoEn).getTime() + diasEspera * 86400000)
            : null
        const detalle = !finEquipo
          ? ''
          : diasHasta(finEquipo) >= 0
            ? `se devuelve ${cuandoEnPalabras(finEquipo)}`
            : `pasó el plazo ${cuandoEnPalabras(finEquipo)}`
        return (
          <Space size={2} direction="vertical">
            <Tag color={equipo.etiqueta}>{equipo.texto}</Tag>
            {detalle && <span style={gris}>{detalle}</span>}
          </Space>
        )
      }
    },
    ...(etapa === 'espera'
      ? [
          {
            title: 'Qué falta',
            dataIndex: 'motivoEspera',
            width: 200,
            ellipsis: true,
            render: (m: string | null) => m || '-'
          }
        ]
      : []),
    {
      title: 'Acciones',
      key: 'opciones',
      width: 100,
      align: 'center' as const,
      render: (_: unknown, t: TicketConsulta) => (
        <BotonOpcion
          tipo="ver"
          titulo="Ver la orden de trabajo"
          icono={<FileTextOutlined />}
          onClick={() => alVer(t)}
        />
      )
    }
  ]

  return (
    <>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <SelectorReparto
        valor={vista.valor}
        cambiar={vista.cambiar}
        siglas={(datos?.tickets ?? []).map((t) => t.sigla)}
      />
      {gruposReparto(
        filtrarReparto(datos?.tickets ?? [], vista.valor),
        vista.valor,
        vista.propio
      ).map((g) => (
        <div key={g.sigla ?? 'uno'} style={{ marginBottom: g.sigla ? 20 : 0 }}>
          <TituloGrupo sigla={g.sigla} cantidad={g.filas.length} />
          <Table
            rowKey="id"
            size="middle"
            loading={datos === null && !error}
            dataSource={g.filas}
            columns={columnas}
            pagination={{ pageSize: 15, hideOnSinglePage: true }}
            tableLayout="fixed"
            scroll={{ x: 1000 }}
            locale={{
              emptyText:
                etapa === 'espera'
                  ? 'No hay tickets esperando repuesto.'
                  : etapa === 'archivados'
                    ? 'No hay tickets archivados.'
                    : 'Todavía no hay tickets cerrados como NO SOLUCIONADO.'
            }}
          />
        </div>
      ))}
    </>
  )
}

function EtapaSinSolucion({ etapa }: Props): React.JSX.Element {
  const navegar = useNavigate()
  const [abierto, setAbierto] = useState<TicketConsulta | null>(null)
  const [pestana, setPestana] = useState('archivados')
  const [cuantos, setCuantos] = useState<{ etapa: number | null; cerrados: number | null }>({
    etapa: null,
    cerrados: null
  })
  const contarEtapa = useCallback((n: number) => setCuantos((c) => ({ ...c, etapa: n })), [])
  const contarCerrados = useCallback((n: number) => setCuantos((c) => ({ ...c, cerrados: n })), [])

  if (abierto) {
    // Un NO SOLUCIONADO puede necesitar el informe tecnico de su equipo
    const desdeTicket: DesdeTicket = {
      numeroTicket: numeroTicket(abierto),
      equipoCodigo: abierto.equipoCodigo
    }
    return (
      <OrdenConsulta
        ticket={abierto}
        alCerrar={() => setAbierto(null)}
        textoVolver="Volver a la lista"
        acciones={
          abierto.estadoId === ESTADOS.NO_SOLUCIONADO && (
            <BotonConAyuda
              ayuda="Abre el informe técnico con la referencia de este ticket para completar el análisis del equipo."
              onClick={() => void navegar('/informe-tecnico', { state: { desdeTicket } })}
            >
              Informe técnico
            </BotonConAyuda>
          )
        }
      />
    )
  }

  if (etapa === 'espera') {
    return (
      <Card
        title={
          <TituloWidget
            icono={<ClockCircleOutlined />}
            ayuda={
              <>
                Tickets <b>EN ESPERA</b> porque falta el repuesto. Tienen 30 días desde que entraron
                en espera; si el repuesto no llega, se archivan solos. Si dejaron el equipo, a los 7
                días se devuelve igual. Cuando llegue el repuesto, se atienden en{' '}
                <b>Atención técnica</b> con &quot;Llegó el repuesto&quot;.
              </>
            }
          >
            En espera de repuesto (30 días)
          </TituloWidget>
        }
      >
        <Lista etapa="espera" alContar={contarEtapa} alVer={setAbierto} />
      </Card>
    )
  }

  return (
    <Card
      title={
        <TituloWidget
          icono={<InboxOutlined />}
          ayuda={
            <>
              Tickets <b>ARCHIVADOS</b>: tienen 3 meses para reabrirse en <b>Modificación</b>, con
              el mismo número, si llega la pieza. Al cumplir los 3 meses se cierran solos como{' '}
              <b>NO SOLUCIONADO</b> (si el equipo sigue en TICs, al devolverlo).
            </>
          }
        >
          Tickets archivados (3 meses)
        </TituloWidget>
      }
    >
      <Tabs
        activeKey={pestana}
        onChange={setPestana}
        items={[
          {
            key: 'archivados',
            label: (
              <Space>
                Esperando pieza
                {cuantos.etapa !== null && (
                  <Badge count={cuantos.etapa} showZero color="#8c8c8c" overflowCount={999} />
                )}
              </Space>
            ),
            children: <Lista etapa="archivados" alContar={contarEtapa} alVer={setAbierto} />
          },
          {
            key: 'cerrados',
            label: (
              <Space>
                No solucionados
                {cuantos.cerrados !== null && (
                  <Badge count={cuantos.cerrados} showZero color="#d4380d" overflowCount={999} />
                )}
              </Space>
            ),
            children: <Lista etapa="cerrados" alContar={contarCerrados} alVer={setAbierto} />
          }
        ]}
      />
    </Card>
  )
}

export default EtapaSinSolucion
