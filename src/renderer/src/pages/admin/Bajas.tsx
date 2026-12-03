import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useState } from 'react'
import {
  Button,
  Alert,
  Card,
  Form,
  Input,
  Modal,
  Segmented,
  Select,
  Space,
  Table,
  Tag,
  message,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  DeleteOutlined,
  FileTextOutlined,
  SearchOutlined,
  StopOutlined,
  UnorderedListOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import OrdenConsulta from '../../components/OrdenConsulta'
import { ESTADOS } from '../../../../shared/tipos'
import type { ItemEscalafon, Persona, TicketConsulta } from '../../../../shared/tipos'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../utils/formato'
import { useSesion } from '../../utils/sesion'
import LineaEquipo from '../../components/LineaEquipo'
import SelectorReparto, { TituloGrupo } from '../../components/SelectorReparto'
import { filtrarReparto, gruposReparto, useRepartoVista } from '../../utils/repartoVista'
import TituloWidget from '../../components/TituloWidget'

// Bajas: aqui van los tickets eliminados.
// Dar de baja deja el ticket como ANULADO con su motivo: nunca se borra de la base.
// Solo se da de baja un ticket PENDIENTE o EN PROCESO (la base no deja desde otro estado).
// El ticket se busca por N.º y ano (034: la numeracion empieza cada ano) o por cedula.
// Abajo, la lista de todos los tickets dados de baja.
// Mismo estilo que Consulta: recuadros "Buscar el ticket" y
// "Resultados", columna "Opciones" con iconos (la papelera para dar de baja, el documento para ver).

// Iconos de cada fila: la papelera si se puede dar de baja (y entro el administrador); si no, ver
function IconoFila({
  ticket,
  darDeBaja,
  alAbrir
}: {
  ticket: TicketConsulta
  darDeBaja: boolean
  alAbrir: () => void
}): React.JSX.Element {
  const n = numeroTicket(ticket)
  return darDeBaja ? (
    <BotonConAyuda
      ayuda="Abre la revisión de baja de este ticket para indicar el motivo y confirmar. Conserva su historial."
      className="boton-opcion opcion-baja"
      type="text"
      danger
      icon={<DeleteOutlined />}
      aria-label={`Dar de baja el ticket ${n}`}
      onClick={alAbrir}
    />
  ) : (
    <BotonConAyuda
      ayuda="Abre la hoja de trabajo de este ticket para consultar sus datos."
      className="boton-opcion opcion-ver"
      type="text"
      icon={<FileTextOutlined />}
      aria-label={`Ver la orden ${n}`}
      onClick={alAbrir}
    />
  )
}

type Modo = 'numero' | 'cedula'

const sePuedeDarDeBaja = (t: TicketConsulta): boolean =>
  t.estadoId === ESTADOS.PENDIENTE || t.estadoId === ESTADOS.EN_PROCESO

function Bajas(): React.JSX.Element {
  const sesion = useSesion()
  // Dar de baja es del administrador (C3, auditoria 2026-11-02): el tecnico encuentra el
  // ticket y lo lee, pero la anulacion la hace quien entra con clave
  const esAdmin = sesion?.rol === 'admin'
  const [modal, contextoModal] = Modal.useModal()
  const [aviso, contextoAviso] = message.useMessage()
  // Primero por cedula (2026-11-26): es lo que la persona sabe; el N.o de ticket, despues
  const [modo, setModo] = useState<Modo>('cedula')
  const [error, setError] = useState('')
  const [seleccionado, setSeleccionado] = useState<TicketConsulta | null>(null)
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Por N.º de ticket y su ano (empieza en el ano actual)
  const [numero, setNumero] = useState('')
  const [anio, setAnio] = useState(() => dayjs().year())
  // Reparto del N.º (063): cada reparto tiene su numeracion. Empieza en el Comando General.
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [repartoBuscar, setRepartoBuscar] = useState<number | null>(null)
  useEffect(() => {
    let vigente = true
    window.api
      .listarRepartos()
      .then((lista) => {
        if (!vigente) return
        setRepartos(lista)
        setRepartoBuscar((actual) => actual ?? lista.find((r) => r.nombre === 'COMG')?.id ?? null)
      })
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [])
  const [buscando, setBuscando] = useState(false)
  // Numero buscado que no existe ('' = sin aviso)
  const [noEncontrado, setNoEncontrado] = useState('')

  // Por cedula
  const [persona, setPersona] = useState<Persona | null>(null)
  const [busqueda, setBusqueda] = useState<{ cedula: string; tickets: TicketConsulta[] } | null>(
    null
  )

  // Tickets dados de baja (null = cargando)
  const [anulados, setAnulados] = useState<TicketConsulta[] | null>(null)

  async function buscar(): Promise<void> {
    if (!numero || !repartoBuscar) return
    setBuscando(true)
    try {
      // "7" o "007" abren el ticket 007 del reparto y del ano elegidos
      const ticket = await window.api.ticketPorNumero(Number(numero), anio, repartoBuscar)
      abrir(ticket)
      const sigla = repartos.find((r) => r.id === repartoBuscar)?.nombre
      setNoEncontrado(ticket ? '' : numeroTicket({ numero: Number(numero), anio, sigla }))
      setError('')
    } catch (err) {
      setError(`No se pudo buscar: ${limpiarError(err)}`)
    } finally {
      setBuscando(false)
    }
  }

  function abrir(ticket: TicketConsulta | null): void {
    setSeleccionado(ticket)
    setMotivo('')
  }

  // CampoCedula avisa con la persona encontrada, o null si la cedula cambia o no consta
  const alPersona = useCallback((p: Persona | null) => setPersona(p), [])
  const cedula = persona?.cedula ?? null

  // Tickets de la persona. Se repite cuando cualquier PC registra o cambia un ticket.
  useEffect(() => {
    if (!cedula) return
    let vigente = true
    const cargar = (): void => {
      window.api
        .ticketsDePersona(cedula)
        .then((tickets) => {
          if (!vigente) return
          setBusqueda({ cedula, tickets })
          setError('')
        })
        .catch((err) => vigente && setError(`No se pudo buscar: ${limpiarError(err)}`))
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [cedula])

  const ticketsPersona = cedula && busqueda?.cedula === cedula ? busqueda.tickets : []
  // Por reparto (2026-11-30): "todos" los agrupa; se puede elegir uno
  const vista = useRepartoVista()
  const tickets = filtrarReparto(ticketsPersona, vista.valor)
  const anuladosVistos = filtrarReparto(anulados ?? [], vista.valor)
  const cargando = cedula !== null && busqueda?.cedula !== cedula && !error

  // Lista de los dados de baja. Se repite cuando cualquier PC registra o cambia un ticket.
  useEffect(() => {
    let vigente = true
    const cargar = (): void => {
      window.api
        .ticketsAnulados()
        .then((lista) => vigente && setAnulados(lista))
        .catch((err) => {
          if (!vigente) return
          setAnulados([])
          setError(`No se pudo cargar la lista de bajas: ${limpiarError(err)}`)
        })
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [])

  // Vuelve a la busqueda: por cedula sigue la misma lista; por numero se escribe otro
  function volver(): void {
    abrir(null)
    if (modo === 'numero') setNumero('')
  }

  // Confirmacion antes de dar de baja: no se puede deshacer
  function confirmarBaja(ticket: TicketConsulta): void {
    const texto = motivo.trim()
    if (!texto) return
    modal.confirm({
      title: `¿Dar de baja el ticket N.º ${numeroTicket(ticket)}?`,
      content: `Quedará como ANULADO con el motivo "${texto}". No se puede deshacer.`,
      okText: 'Sí, dar de baja',
      okButtonProps: { danger: true },
      cancelText: 'No',
      onOk: () => darDeBaja(ticket, texto)
    })
  }

  async function darDeBaja(ticket: TicketConsulta, texto: string): Promise<void> {
    setEnviando(true)
    try {
      await window.api.anularTicket(ticket.id, texto)
      aviso.success(`El ticket N.º ${numeroTicket(ticket)} se dio de baja.`)
      // Se vuelve a leer para mostrarlo ya como ANULADO
      abrir(await window.api.obtenerOrden(ticket.id))
    } catch (err) {
      aviso.error(limpiarError(err))
    } finally {
      setEnviando(false)
    }
  }

  const columnas: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 110,
      align: 'center',
      render: (_: number, t) => <b>{numeroTicket(t)}</b>
    },
    {
      title: 'Fecha',
      dataIndex: 'creadoEn',
      width: 150,
      align: 'center',
      render: (f: string) => fechaHora(f)
    },
    { title: 'Requerimiento', dataIndex: 'descripcion', ellipsis: true },
    {
      title: 'Estado',
      dataIndex: 'estado',
      width: 130,
      align: 'center',
      // Debajo, donde esta el equipo (para no confundir "sin equipo" con "ya se lo llevo")
      render: (estado: string, t: TicketConsulta) => (
        <>
          <Tag color={colorEstado(estado)}>{estado}</Tag>
          <LineaEquipo ticket={t} />
        </>
      )
    },
    {
      title: 'Acciones',
      key: 'opciones',
      width: 100,
      align: 'center',
      render: (_: unknown, t: TicketConsulta) => (
        <IconoFila ticket={t} darDeBaja={sePuedeDarDeBaja(t) && esAdmin} alAbrir={() => abrir(t)} />
      )
    }
  ]

  const columnasAnulados: ColumnsType<TicketConsulta> = [
    {
      title: 'N.º',
      dataIndex: 'id',
      width: 110,
      align: 'center',
      render: (_: number, t) => <b>{numeroTicket(t)}</b>
    },
    {
      title: 'Fecha',
      dataIndex: 'creadoEn',
      width: 150,
      align: 'center',
      render: (f: string) => fechaHora(f)
    },
    { title: 'Usuario', dataIndex: 'solicitante', width: 220, ellipsis: true },
    { title: 'Requerimiento', dataIndex: 'descripcion', ellipsis: true },
    { title: 'Motivo de la baja', dataIndex: 'motivoAnulacion', ellipsis: true },
    {
      title: 'Acciones',
      key: 'opciones',
      width: 100,
      align: 'center',
      render: (_: unknown, t: TicketConsulta) => (
        <IconoFila ticket={t} darDeBaja={false} alAbrir={() => abrir(t)} />
      )
    }
  ]

  // Debajo de la orden: el motivo y "Dar de baja", o por que no se puede
  function formularioBaja(ticket: TicketConsulta): React.JSX.Element {
    if (ticket.estadoId === ESTADOS.ANULADO) {
      return (
        <Typography.Paragraph type="secondary" style={{ marginTop: 24 }}>
          {'Este ticket ya está dado de baja.'}
        </Typography.Paragraph>
      )
    }
    if (!sePuedeDarDeBaja(ticket)) {
      return (
        <Alert
          type="warning"
          showIcon
          title={`No se puede dar de baja: el ticket está ${ticket.estado}.`}
          description="Solo se dan de baja los tickets ESPERANDO ATENCIÓN o SIENDO ATENDIDO."
          style={{ marginTop: 24 }}
        />
      )
    }
    if (!esAdmin) {
      return (
        <Typography.Paragraph type="secondary" style={{ marginTop: 24 }}>
          {'Solo el administrador puede dar de baja el ticket.'}
          <br />
          {
            'Entra como administrador para anularlo, o pídelo a quien tiene la clave. Aquí puedes revisar el ticket con calma.'
          }
        </Typography.Paragraph>
      )
    }
    return (
      <Form layout="vertical" style={{ marginTop: 24 }}>
        <Form.Item label="Motivo de la baja" required>
          <Input.TextArea
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            autoSize={{ minRows: 3 }}
            placeholder="Ej.: ticket duplicado del N.º 006"
          />
        </Form.Item>
        <Space>
          <BotonConAyuda
            ayuda="Pide confirmar la baja de este ticket y registra el motivo indicado."
            type="primary"
            danger
            icon={<DeleteOutlined />}
            disabled={!motivo.trim()}
            loading={enviando}
            onClick={() => confirmarBaja(ticket)}
          >
            Dar de baja
          </BotonConAyuda>
          <Button onClick={volver}>Cancelar</Button>
        </Space>
      </Form>
    )
  }

  // Mientras se ve un ticket, la busqueda y la lista solo se ocultan: al volver sigue la misma cedula
  return (
    <>
      {contextoModal}
      {contextoAviso}
      {seleccionado && (
        <OrdenConsulta ticket={seleccionado} alCerrar={volver} textoVolver="Buscar otro ticket">
          {formularioBaja(seleccionado)}
        </OrdenConsulta>
      )}

      <div style={{ display: seleccionado ? 'none' : undefined }}>
        <Card title={<TituloWidget icono={<StopOutlined />}>Baja de tickets</TituloWidget>}>
          {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
          <Card
            type="inner"
            size="small"
            title={<TituloWidget icono={<SearchOutlined />}>Buscar el ticket</TituloWidget>}
            className="recuadro"
          >
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <Segmented<Modo>
                value={modo}
                onChange={setModo}
                options={[
                  { value: 'cedula', label: 'Por cédula' },
                  { value: 'numero', label: 'Por N.º de ticket' }
                ]}
              />
            </div>

            {/* Por N.º de ticket: se va directo al ticket */}
            <div style={{ display: modo === 'numero' ? undefined : 'none' }}>
              <Form layout="vertical" style={{ maxWidth: 520, margin: '0 auto' }}>
                <Form.Item label="Reparto, N.º de ticket y año">
                  <Space.Compact style={{ width: '100%' }}>
                    <Select
                      size="large"
                      value={repartoBuscar}
                      onChange={(r) => {
                        setRepartoBuscar(r)
                        setNoEncontrado('')
                      }}
                      options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
                      showSearch
                      optionFilterProp="label"
                      style={{ width: 150 }}
                      // La lista mas ancha que el campo, para leer la sigla completa (2026-12-01)
                      popupMatchSelectWidth={240}
                      aria-label="Reparto del ticket"
                    />
                    <Input
                      size="large"
                      value={numero}
                      onChange={(e) => {
                        setNumero(e.target.value.replace(/\D/g, ''))
                        setNoEncontrado('')
                      }}
                      onPressEnter={buscar}
                      placeholder="Ej.: 7"
                      inputMode="numeric"
                      maxLength={6}
                      autoFocus
                    />
                    <Select
                      size="large"
                      value={anio}
                      onChange={(a) => {
                        setAnio(a)
                        setNoEncontrado('')
                      }}
                      // Desde 2026, el primer ano del sistema, hasta el actual
                      options={Array.from(
                        { length: Math.max(1, dayjs().year() - 2025) },
                        (_, i) => {
                          const a = dayjs().year() - i
                          return { value: a, label: a }
                        }
                      )}
                      style={{ width: 100 }}
                      aria-label="Año del ticket"
                    />
                    <Button
                      size="large"
                      type="primary"
                      icon={<SearchOutlined />}
                      loading={buscando}
                      disabled={!numero}
                      onClick={buscar}
                    >
                      Buscar
                    </Button>
                  </Space.Compact>
                </Form.Item>
              </Form>
              {noEncontrado && (
                <Alert
                  type="warning"
                  showIcon
                  title={`No existe el ticket N.º ${noEncontrado}.`}
                  style={{ maxWidth: 420, margin: '0 auto' }}
                />
              )}
            </div>

            {/* Por cedula: los tickets de esa persona, para elegir cual dar de baja */}
            <div style={{ display: modo === 'cedula' ? undefined : 'none' }}>
              <Form layout="vertical" style={{ maxWidth: 480 }}>
                <Form.Item
                  label="Buscar solicitante (cédula o apellidos)"
                  style={{ marginBottom: 0 }}
                >
                  <CampoCedula onPersona={alPersona} />
                </Form.Item>
              </Form>
            </div>
          </Card>

          {modo === 'cedula' && persona && (
            <Card
              type="inner"
              size="small"
              title={
                <TituloWidget
                  icono={<UnorderedListOutlined />}
                >{`Resultados: ${persona.grado} ${persona.nombres} (${tickets.length})`}</TituloWidget>
              }
              className="recuadro"
            >
              <SelectorReparto
                valor={vista.valor}
                cambiar={vista.cambiar}
                siglas={ticketsPersona.map((t) => t.sigla)}
              />
              {gruposReparto(tickets, vista.valor, vista.propio).map((g) => (
                <div key={g.sigla ?? 'uno'} style={{ marginBottom: g.sigla ? 20 : 0 }}>
                  <TituloGrupo sigla={g.sigla} cantidad={g.filas.length} />
                  <Table
                    rowKey="id"
                    size="middle"
                    loading={cargando}
                    dataSource={g.filas}
                    columns={columnas}
                    pagination={{ pageSize: 15, hideOnSinglePage: true }}
                    tableLayout="fixed"
                    scroll={{ x: 700 }}
                    locale={{ emptyText: 'Esta persona no tiene tickets.' }}
                  />
                </div>
              ))}
            </Card>
          )}
        </Card>

        <Card
          title={<TituloWidget icono={<StopOutlined />}>Tickets dados de baja</TituloWidget>}
          style={{ marginTop: 24 }}
        >
          <SelectorReparto
            valor={vista.valor}
            cambiar={vista.cambiar}
            siglas={(anulados ?? []).map((t) => t.sigla)}
          />
          {gruposReparto(anuladosVistos, vista.valor, vista.propio).map((g) => (
            <div key={g.sigla ?? 'anulados'} style={{ marginBottom: g.sigla ? 20 : 0 }}>
              <TituloGrupo sigla={g.sigla} cantidad={g.filas.length} />
              <Table
                rowKey="id"
                size="middle"
                loading={anulados === null}
                dataSource={g.filas}
                columns={columnasAnulados}
                pagination={{ pageSize: 15, hideOnSinglePage: true }}
                tableLayout="fixed"
                scroll={{ x: 900 }}
                locale={{ emptyText: 'Todavía no hay tickets dados de baja.' }}
              />
            </div>
          ))}
        </Card>
      </div>
    </>
  )
}

export default Bajas
