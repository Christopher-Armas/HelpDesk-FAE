import { equipoPorAsignar, equipoPorRegistrar } from '../../../../shared/equipoPorRegistrar'
import AyudaControl from '../../components/AyudaControl'
import { useCallback, useEffect, useState } from 'react'
import { Button, Alert, Badge, Card, Space, Table, Tabs, Tag, Typography, message } from 'antd'
import {
  AppstoreOutlined,
  ClockCircleOutlined,
  PauseCircleOutlined,
  RollbackOutlined,
  ToolOutlined,
  UserOutlined
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import PanelTicket from '../../components/PanelTicket'
import EquiposDevueltos from '../../components/EquiposDevueltos'
import { ESTADOS, type BandejaAtencion, type TicketAtencion } from '../../../../shared/tipos'
import { colorEstado, limpiarError, numeroTicket, semaforo, soloFecha } from '../../utils/formato'
import { colorDePlazo, diaDePlazo, equipoPorDevolver } from '../../../../shared/etapas'
import LineaEquipo from '../../components/LineaEquipo'
import { EtiquetaPrioridad } from '../../components/PrioridadTicket'
import TituloWidget from '../../components/TituloWidget'
import SelectorReparto from '../../components/SelectorReparto'
import { useRepartoVista } from '../../utils/repartoVista'

// Cada cuanto se recarga la lista, ademas de con cada aviso de cambio
const RECARGAR_MS = 2 * 60 * 1000

// "Todos": todos los tickets abiertos con su estado. Los cerrados (solucionados o dados de baja)
// no estan aqui: se ven en Consulta.
// Cada pestana con su icono y el color de su estado (estilo de widgets)
const pestanas: {
  key: string
  titulo: string
  estado: number | null
  icono: React.ReactNode
  color: string
}[] = [
  { key: 'todos', titulo: 'Todos', estado: null, icono: <AppstoreOutlined />, color: '#1677ff' },
  {
    key: 'pendientes',
    titulo: 'Esperando atención',
    estado: ESTADOS.PENDIENTE,
    icono: <ClockCircleOutlined />,
    color: '#d48806'
  },
  {
    key: 'proceso',
    titulo: 'Siendo atendidos',
    estado: ESTADOS.EN_PROCESO,
    icono: <ToolOutlined />,
    color: '#1677ff'
  },
  {
    key: 'espera',
    titulo: 'En espera',
    estado: ESTADOS.EN_ESPERA,
    icono: <PauseCircleOutlined />,
    color: '#d46b08'
  },
  {
    key: 'devolver',
    titulo: 'Equipos por devolver',
    estado: ESTADOS.ARCHIVADO,
    icono: <RollbackOutlined />,
    color: '#cf1322'
  }
]

// Atencion tecnica (antes "Atencion de incidencias", 2026-11-02): la bandeja del tecnico, con una pestana por estado.
// Mismo estilo que Modificacion: lista en una tarjeta con "Abrir ticket" en cada fila,
// y la orden de trabajo se abre en lugar de la lista, con "Volver a la lista".
// La lista se actualiza sola cuando cualquier PC registra o cambia un ticket.
interface Props {
  // Ticket que se abre directo (al hacer clic en un aviso de la campana)
  ticketInicial?: number
  // "Equipos por devolver" del menu Consulta de incidencias: solo esa lista, con su propio titulo
  // y sin las pestanas de Atencion (2026-11-02)
  soloDevolver?: boolean
}

function Atencion({ ticketInicial, soloDevolver = false }: Props): React.JSX.Element {
  // Los mensajes viven aqui para que se vean aunque la orden se cierre (por ejemplo, al solucionar)
  const [aviso, contextoAviso] = message.useMessage()
  const [bandeja, setBandeja] = useState<BandejaAtencion | null>(null)
  const [error, setError] = useState('')
  const [pestana, setPestana] = useState<string>('todos')
  // Equipos por devolver: lista de los que faltan o de los ya devueltos, y cuantos devueltos hay
  const [verDevueltos, setVerDevueltos] = useState('porDevolver')
  const [totalDevueltos, setTotalDevueltos] = useState<number | null>(null)
  const [seleccionado, setSeleccionado] = useState<number | null>(ticketInicial ?? null)
  // Ultima imagen de la orden abierta (A2, auditoria 2026-11-02): si la bandeja la pierde
  // porque otra PC la soluciono o la anulo, se muestra en modo solo lectura con un aviso
  // en vez de devolver al tecnico a la lista y hacerle perder lo que habia escrito.
  const [ultimoAbierto, setUltimoAbierto] = useState<TicketAtencion | null>(null)
  // Por reparto (2026-11-30, pedido de Christopher): para no mezclar los tickets de distintos
  // repartos. "Todos" los muestra agrupados, un bloque por reparto (utils/repartoVista.ts).
  const vista = useRepartoVista()
  const repartoVer = vista.valor

  const cargar = useCallback(async (): Promise<void> => {
    try {
      const nueva = await window.api.bandejaAtencion()
      setBandeja(nueva)
      // Si la orden abierta sigue en la lista se refresca; si otra PC la cerro, se queda
      // con la ultima imagen conocida (que ya no va a cambiar)
      setUltimoAbierto((antes) => {
        if (antes === null) return null
        const vigente = nueva.tickets.find((t) => t.id === antes.id)
        return vigente ?? antes
      })
      setError('')
    } catch (err) {
      setError(`No se pudo cargar la lista: ${limpiarError(err)}`)
    }
  }, [])

  // Al abrir carga la lista. Despues, con cada aviso de cambio y cada 2 minutos (para que los dias
  // del plazo se actualicen). El archivado de los vencidos lo hace el proceso principal (automatico.ts).
  useEffect(() => {
    // La primera carga va en una promesa: React no quiere cambios de estado directos en el efecto
    void Promise.resolve().then(cargar)
    const intervalo = setInterval(() => void cargar(), RECARGAR_MS)
    const dejarDeEscuchar = window.api.alCambiarTickets(() => {
      void cargar()
    })
    return () => {
      clearInterval(intervalo)
      dejarDeEscuchar()
    }
  }, [cargar])

  // Primero los casos prioritarios y luego de la prioridad mas alta a la mas baja (067); dentro de
  // cada prioridad, el orden de siempre (del mas nuevo al mas antiguo)
  const todos = [...(bandeja?.tickets ?? [])].sort(
    (a, b) => Number(b.casoPrioritario) - Number(a.casoPrioritario) || b.prioridad - a.prioridad
  )
  const agrupados = repartoVer === 'todos'
  const tickets = agrupados || !repartoVer ? todos : todos.filter((t) => t.sigla === repartoVer)
  // Repartos con tickets en la bandeja, para elegir otro
  const siglas = [...new Set(todos.map((t) => t.sigla))].sort()
  const diasEspera = bandeja?.diasEspera ?? 7
  const diasRepuesto = bandeja?.diasRepuesto ?? 30
  const diasAtencion = bandeja?.diasAtencion ?? 7
  // Que hay en cada pestana y que plazo corre, en una linea
  // Siguen el orden de lo que ve el tecnico: "Atender" en la lista y luego el boton de adentro
  const ayudas: Record<string, string> = {
    todos: `Aquí está todo lo que falta por hacer. Los colores avisan el tiempo: verde va bien, amarillo se acaba el plazo y rojo ya se pasó. Abra cualquiera con "Abrir ticket".`,
    pendientes: `Tickets nuevos que nadie ha tomado. Pulse "Abrir ticket", elija el técnico y pulse "Empezar a atender". Hay ${diasAtencion} días para atenderlos; si dejaron el equipo, al día ${diasEspera} se archivan solos.`,
    proceso: `Tickets que un técnico ya está trabajando. Pulse "Abrir ticket", llene la hoja y pulse "Solucionar". Si falta un repuesto, use "Poner en espera" para que no salga como atrasado.`,
    espera: `Tickets que esperan un repuesto. Cuando llegue, pulse "Abrir ticket" y luego "Llegó el repuesto". Hay ${diasRepuesto} días; si no llega, se archivan solos. Si dejaron el equipo, al día ${diasEspera} se devuelve.`,
    devolver: `Equipos que ya cumplieron ${diasEspera} días en TICs. Llame a la persona, pulse "Abrir ticket", entréguele su equipo y pulse "Equipo devuelto". El aviso de la campana se quita solo.`
  }

  // Equipos que hay que devolver: archivados, y EN ESPERA con los 7 dias cumplidos (029)
  // La pantalla aparte "Equipos por devolver" no tiene selector: muestra los de todos los repartos
  const porDevolver = (soloDevolver ? todos : tickets).filter((t) =>
    equipoPorDevolver(t, diasEspera)
  )
  const ticketAbierto = todos.find((t) => t.id === seleccionado) ?? null

  // Recuerda la orden mientras este abierta; se limpia al cerrarla
  // (la actualizacion de la imagen va en "cargar"; aqui solo la primera al abrir desde la tabla)

  // El ticket seleccionado ya no esta en la bandeja, pero la orden llego a abrirse:
  // es la version "otra PC la cerro" (la propia la cierra PanelTicket con alCerrar)
  const ticketCerradoAfuera =
    seleccionado !== null && !ticketAbierto && ultimoAbierto?.id === seleccionado
      ? ultimoAbierto
      : null

  // La lista solo muestra N.º, fecha, solicitante, reparto y estado, igual en todas las pestanas
  // (como en Consulta y Modificacion). El problema, la cedula, el telefono, el tecnico
  // y todo lo demas se ve al abrir el ticket con "Abrir ticket".
  const columnas: ColumnsType<TicketAtencion> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 90,
      // Sin el ano si es de este ano, como en todas las pantallas (numeroTicket, 2026-11-12)
      render: (_: number, t) => <b>{numeroTicket(t)}</b>
    },
    {
      // Fecha en que se registro el ticket en Altas (sin la hora)
      title: 'Fecha',
      dataIndex: 'creadoEn',
      width: 100,
      render: (f: string) => soloFecha(f)
    },
    {
      // Prioridad del ticket y, si lo es, "Caso prioritario" (067)
      title: 'Prioridad',
      key: 'prioridad',
      width: 150,
      render: (_: unknown, t: TicketAtencion) => (
        <>
          <EtiquetaPrioridad nivel={t.prioridad} caso={t.casoPrioritario} />
          {equipoPorRegistrar(t.descripcion) && <Tag>Equipo por registrar</Tag>}
          {equipoPorAsignar(t.descripcion) && <Tag>Equipo por asignar</Tag>}
        </>
      )
    },
    { title: 'Solicitante', dataIndex: 'solicitante', ellipsis: true },
    { title: 'Reparto del solicitante', dataIndex: 'reparto', width: 200, ellipsis: true },
    {
      // Estado con su color y el plazo que le toca (029):
      // - PENDIENTE y EN PROCESO con el equipo en TICs: "Dia N de 7"; sin equipo, sus 7 dias para
      //   atenderlo desde que se registro, y al vencer "Atrasado" (no se archiva).
      // - EN ESPERA: "Dia N de 30" esperando el repuesto, y aparte el equipo (sus 7 dias, o
      //   "Devolver equipo" si ya se cumplieron, o "Equipo devuelto").
      // - ARCHIVADO (aqui solo con el equipo por devolver): los dias del equipo, en rojo.
      title: 'Estado',
      width: 320,
      render: (_: unknown, t: TicketAtencion) => {
        const plazo = semaforo(t, diasEspera)
        const espera =
          t.estadoId === ESTADOS.EN_ESPERA && t.enEsperaDesde
            ? diaDePlazo(t.enEsperaDesde, diasRepuesto)
            : null
        const devolver = equipoPorDevolver(t, diasEspera)
        const atencion =
          !t.equipoRecibidoEn &&
          (t.estadoId === ESTADOS.PENDIENTE || t.estadoId === ESTADOS.EN_PROCESO)
            ? diaDePlazo(t.creadoEn, diasAtencion)
            : null
        // Segunda linea: donde esta el equipo, con las mismas palabras en toda la app
        const diasEquipo =
          espera && plazo && !devolver ? `día ${plazo.dias} de ${diasEspera}` : undefined
        return (
          <div>
            <Space size={4} wrap>
              {/* Siendo atendido: el tecnico va en la misma etiqueta (2026-12-02, pedido de
              Christopher: dos lineas con lo mismo se veia repetido) */}
              <Tag color={colorEstado(t.estado)}>
                {t.estado}
                {t.estadoId === ESTADOS.EN_PROCESO &&
                  t.tecnico &&
                  ` POR ${t.tecnico.toUpperCase()}`}
              </Tag>
              {espera && (
                <Tag color={colorDePlazo(espera)}>
                  Día {espera.actual} de {espera.total}
                </Tag>
              )}
              {/* Equipo en TICs, PENDIENTE o EN PROCESO: sus dias antes de archivarse */}
              {plazo && !espera && (
                <Tag color={plazo.color}>
                  Día {plazo.dias} de {diasEspera}
                </Tag>
              )}
              {/* Sin equipo, PENDIENTE o EN PROCESO: dias para atenderlo; al vencer, atrasado */}
              {atencion &&
                (atencion.vencido ? (
                  <Tag color="red">
                    {t.estadoId === ESTADOS.PENDIENTE
                      ? 'Atrasado sin atender'
                      : 'Atrasado sin solucionar'}{' '}
                    · {dayjs().diff(dayjs(t.creadoEn), 'day') + 1} días
                  </Tag>
                ) : (
                  <Tag color={colorDePlazo(atencion)}>
                    Día {atencion.actual} de {atencion.total}
                  </Tag>
                ))}
              {/* Archivado: los dias que lleva el equipo en TICs, en rojo porque ya paso el plazo */}
              {t.estadoId === ESTADOS.ARCHIVADO && t.equipoRecibidoEn && (
                <Tag color="red">
                  Día {dayjs().diff(dayjs(t.equipoRecibidoEn), 'day') + 1} de {diasEspera}
                </Tag>
              )}
            </Space>
            <LineaEquipo ticket={t} diasEspera={diasEspera} extra={diasEquipo} />
            {/* En espera u otro estado con tecnico: quien lo tiene, en una linea aparte */}
            {t.tecnico && t.estadoId !== ESTADOS.EN_PROCESO && (
              <div className="atendido-por">
                <UserOutlined /> Técnico: <b>{t.tecnico}</b>
              </div>
            )}
          </div>
        )
      }
    }
  ]

  // Ultima columna de todas las pestanas, como "Modificar" en Modificacion
  const columnaAtender = {
    title: 'Acciones',
    key: 'accion',
    width: 140,
    // Con icono y texto: el mismo estilo de "Opciones" de las otras pantallas,
    // pero con la palabra, porque las guias de cada pestana dicen "pulse Atender"
    render: (_: unknown, t: TicketAtencion) => (
      // Boton principal azul (especificacion UX, 2026-11-30): se distingue de las etiquetas de estado
      <Button
        type="primary"
        size="small"
        icon={soloDevolver ? <RollbackOutlined /> : <ToolOutlined />}
        onClick={() => {
          setSeleccionado(t.id)
          setUltimoAbierto(t)
        }}
      >
        Abrir ticket
      </Button>
    )
  }

  // Orden cerrada por otra PC mientras se editaba: aviso persistente y la hoja queda para copiar
  if (ticketCerradoAfuera) {
    return (
      <>
        {contextoAviso}
        <Alert
          type="warning"
          showIcon
          style={{ maxWidth: 760, margin: '0 auto', marginBottom: 16 }}
          title={`El ticket N.º ${numeroTicket(ticketCerradoAfuera)} ya no está en la bandeja`}
          description="Otra PC lo cerró (solucionado o anulado) mientras lo atendías. Puedes copiar lo que escribiste abajo; revisa el estado real en la lista antes de nada."
        />
        <PanelTicket
          key={`fuera-${ticketCerradoAfuera.id}`}
          ticket={ticketCerradoAfuera}
          diasEspera={diasEspera}
          diasRepuesto={diasRepuesto}
          diasAtencion={diasAtencion}
          alCerrar={() => {
            setUltimoAbierto(null)
            setSeleccionado(null)
          }}
          alCambiar={cargar}
          aviso={aviso}
          soloLectura
        />
      </>
    )
  }

  // Orden de trabajo abierta: reemplaza a la lista
  if (ticketAbierto) {
    return (
      <>
        {contextoAviso}
        <PanelTicket
          // Al abrir otro ticket, la hoja empieza de nuevo (lo que se lleno era del anterior)
          key={ticketAbierto.id}
          ticket={ticketAbierto}
          diasEspera={diasEspera}
          diasRepuesto={diasRepuesto}
          diasAtencion={diasAtencion}
          alCerrar={() => setSeleccionado(null)}
          alCambiar={cargar}
          aviso={aviso}
          soloDevolver={soloDevolver}
        />
      </>
    )
  }

  // Equipos por devolver: solo los archivados con el equipo en TICs, sin pestanas
  if (soloDevolver) {
    return (
      <Card
        title={
          <TituloWidget
            icono={<RollbackOutlined />}
            ayuda={
              <>
                Equipos que cumplieron {diasEspera} días en TICs sin solución: tickets archivados, o
                EN ESPERA del repuesto (el ticket sigue esperando, pero el equipo se devuelve). Hay
                que devolverlo a su dueño: abra el ticket y use &quot;Equipo devuelto&quot;. Los que
                ya se entregaron quedan en &quot;Ya devueltos&quot;, con la fecha y quién se lo
                llevó.
              </>
            }
          >
            Equipos por devolver
          </TituloWidget>
        }
      >
        {contextoAviso}
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
        <Tabs
          activeKey={verDevueltos}
          onChange={setVerDevueltos}
          items={[
            {
              key: 'porDevolver',
              label: (
                <Space>
                  Por devolver
                  <Badge
                    count={porDevolver.length}
                    showZero
                    color={porDevolver.length > 0 ? 'red' : '#8c8c8c'}
                  />
                </Space>
              ),
              children: (
                <Table
                  rowKey="id"
                  size="middle"
                  loading={bandeja === null && !error}
                  dataSource={porDevolver}
                  columns={[...columnas, columnaAtender]}
                  pagination={{ pageSize: 15, hideOnSinglePage: true }}
                  tableLayout="fixed"
                  scroll={{ x: 800 }}
                  locale={{ emptyText: 'No hay equipos por devolver.' }}
                />
              )
            },
            {
              key: 'devueltos',
              label: (
                <Space>
                  Ya devueltos
                  {totalDevueltos !== null && (
                    <Badge count={totalDevueltos} showZero color="#52c41a" overflowCount={999} />
                  )}
                </Space>
              ),
              children: <EquiposDevueltos alContar={setTotalDevueltos} />
            }
          ]}
        />
      </Card>
    )
  }

  return (
    <Card title={<TituloWidget icono={<ToolOutlined />}>Atención técnica</TituloWidget>}>
      {contextoAviso}
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

      <SelectorReparto valor={vista.valor} cambiar={vista.cambiar} siglas={siglas} />

      <Tabs
        activeKey={pestana}
        onChange={setPestana}
        items={pestanas.map((p) => {
          const lista =
            p.key === 'devolver'
              ? porDevolver
              : p.estado === null
                ? tickets
                : tickets.filter((t) => t.estadoId === p.estado)
          return {
            key: p.key,
            label: (
              // Icono y contador del color de la pestana; el contador gris si esta en 0
              <AyudaControl ayuda={ayudas[p.key]}>
                <span
                  className="pestana-widget"
                  style={{ '--widget': p.color } as React.CSSProperties}
                >
                  <span className="widget-icono">{p.icono}</span>
                  {p.titulo}
                  <Badge
                    count={lista.length}
                    showZero
                    color={lista.length > 0 ? p.color : '#bfbfbf'}
                  />
                </span>
              </AyudaControl>
            ),
            children: (
              <>
                {(agrupados && lista.length > 0
                  ? [...new Set(lista.map((t) => t.sigla))].sort()
                  : [null]
                ).map((grupo) => {
                  const filas = grupo === null ? lista : lista.filter((t) => t.sigla === grupo)
                  return (
                    <div key={grupo ?? 'uno'} style={{ marginBottom: agrupados ? 20 : 0 }}>
                      {grupo !== null && (
                        <Typography.Title level={5} style={{ margin: '4px 0 8px' }}>
                          {grupo} ({filas.length})
                        </Typography.Title>
                      )}
                      <Table
                        rowKey="id"
                        size="middle"
                        loading={bandeja === null && !error}
                        dataSource={filas}
                        columns={[...columnas, columnaAtender]}
                        rowClassName={(t: TicketAtencion) =>
                          t.casoPrioritario ? 'fila-caso-prioritario' : ''
                        }
                        pagination={{ pageSize: 15, hideOnSinglePage: true }}
                        tableLayout="fixed"
                        // Solo si la ventana es muy angosta aparece la barra; en pantalla completa cabe entera
                        scroll={{ x: 800 }}
                        locale={{ emptyText: 'No hay tickets aquí.' }}
                      />
                    </div>
                  )
                })}
              </>
            )
          }
        })}
      />
    </Card>
  )
}

export default Atencion
