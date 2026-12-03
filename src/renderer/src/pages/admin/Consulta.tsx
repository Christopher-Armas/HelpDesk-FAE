import BotonConAyuda from '../../components/BotonConAyuda'
import { useCallback, useEffect, useState } from 'react'
import {
  Button,
  Alert,
  Card,
  Checkbox,
  DatePicker,
  Descriptions,
  Form,
  Input,
  Modal,
  Row,
  Col,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  FileTextOutlined,
  FilterOutlined,
  PrinterOutlined,
  SearchOutlined,
  UnorderedListOutlined,
  UserOutlined
} from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import TicketsRecientes from '../../components/TicketsRecientes'
import VistaOrdenes from '../../components/VistaOrdenes'
import { firmasListas, useFirmasOrden } from '../../utils/firmas'
import {
  ESTADOS,
  type FirmasOrden,
  type Persona,
  type TicketConsulta
} from '../../../../shared/tipos'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../utils/formato'
import LineaEquipo from '../../components/LineaEquipo'
import SelectorReparto, { TituloGrupo } from '../../components/SelectorReparto'
import { filtrarReparto, gruposReparto, useRepartoVista } from '../../utils/repartoVista'
import TituloWidget from '../../components/TituloWidget'
import BotonVolver from '../../components/BotonVolver'

// Estados para el filtro, con el mismo nombre y color que en la base: EN_PROCESO se muestra "EN PROCESO"
const OPCIONES_ESTADO = Object.entries(ESTADOS).map(([clave, id]) => {
  const nombre = clave.replace('_', ' ')
  return { value: id, label: <Tag color={colorEstado(nombre)}>{nombre}</Tag> }
})

// Consulta: se busca solo por cedula (2026-10-27; antes tambien por N.º de ticket).
// Salen todos los tickets de esa persona, de cualquier estado (tambien los solucionados y anulados),
// y se filtran por fecha y por estado.
// Es SOLO PARA CONSULTAR: no hay botones que cambien el ticket. Aqui se imprimen las ordenes de
// trabajo: la abierta con "Imprimir orden", o con la impresora de Resultados, que pregunta
// cuales de la lista (todas o las que se marquen).
// La orden de trabajo se abre en lugar de la lista, con "Volver a la lista".
// Tres recuadros, cada uno con su fondo: el solicitante, los filtros de
// busqueda y los resultados. En cada fila, iconos para ver la orden o imprimir solo esa, bajo el
// titulo "Opciones", y la tabla centrada.

function Consulta(): React.JSX.Element {
  const [persona, setPersona] = useState<Persona | null>(null)
  // Tickets de la persona, guardados junto a su cedula para no mezclar con una busqueda vieja
  const [busqueda, setBusqueda] = useState<{ cedula: string; tickets: TicketConsulta[] } | null>(
    null
  )
  const [error, setError] = useState('')
  const [fechas, setFechas] = useState<[Dayjs | null, Dayjs | null] | null>(null)
  const [estadoId, setEstadoId] = useState<number | undefined>()
  const [numero, setNumero] = useState('')
  const [seleccionado, setSeleccionado] = useState<number | null>(null)
  // Un ticket abierto desde "Tickets recientes", sin buscar a la persona (2026-11-17)
  const [reciente, setReciente] = useState<TicketConsulta | null>(null)
  // Impresion de ordenes de trabajo: la impresora de Resultados abre una ventana para elegir cuales
  const [aviso, contextoAviso] = message.useMessage()
  const [eligiendo, setEligiendo] = useState(false)
  const [elegidos, setElegidos] = useState<number[]>([])
  const [imprimiendo, setImprimiendo] = useState(false)
  // Firmas del supervisor y del jefe de departamento al imprimir: empiezan con las guardadas en
  // Firmas de la orden y se pueden cambiar sobre la hoja solo para esa impresion (2026-11-27)
  const [firmasPara, setFirmasPara] = useState<number[] | null>(null)
  const [firmas, setFirmas] = useFirmasOrden()
  // Campos del tecnico que tiene la hoja que se ve (los que faltan en la base)
  const [camposTecnico, setCamposTecnico] = useState<string[]>([])
  const listas = firmasListas(firmas, camposTecnico)
  // La hoja del ticket abierto: se ve como se imprime (2026-11-25); id y su HTML
  const [hojaAbierta, setHojaAbierta] = useState<{ id: number; html: string } | null>(null)
  // La hoja de trabajo para escribir los nombres sobre ella; null mientras se arma
  const [vistaHtml, setVistaHtml] = useState<string | null>(null)

  // CampoCedula avisa con la persona encontrada, o null si la cedula cambia o no consta
  const alPersona = useCallback((p: Persona | null) => {
    setPersona(p)
    setSeleccionado(null)
  }, [])

  const cedula = persona?.cedula ?? null

  // Trae los tickets de la persona. Se repite cuando cualquier PC registra o cambia un ticket.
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
        .catch((err) => vigente && setError(`No se pudo consultar: ${limpiarError(err)}`))
    }
    cargar()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargar)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [cedula])

  const todos = cedula && busqueda?.cedula === cedula ? busqueda.tickets : []
  // Por reparto (2026-11-30): "todos" los agrupa; se puede elegir uno
  const vista = useRepartoVista()
  const cargando = cedula !== null && busqueda?.cedula !== cedula && !error

  // Filtros de fecha (dia completo) y estado, sobre los tickets de la persona
  const [desde, hasta] = fechas ?? [null, null]
  const tickets = filtrarReparto(todos, vista.valor).filter((t) => {
    const fecha = dayjs(t.creadoEn)
    if (desde && fecha.isBefore(desde.startOf('day'))) return false
    if (hasta && fecha.isAfter(hasta.endOf('day'))) return false
    // N.º del ticket en su ano (034): "7" o "007" encuentran el 007 de cualquier ano
    if (numero && t.numero !== Number(numero)) return false
    return estadoId === undefined || t.estadoId === estadoId
  })
  const hayFiltros = Boolean(fechas) || estadoId !== undefined || numero !== ''
  // Resumen de lo que va a llevar el PDF, contado por estado: se
  // sabe que se imprime antes de imprimir, no al abrir el archivo ya hecho)
  const resumenElegidos = Array.from(
    tickets
      .filter((t) => elegidos.includes(t.id))
      .reduce((cuenta, t) => {
        cuenta.set(t.estado, (cuenta.get(t.estado) ?? 0) + 1)
        return cuenta
      }, new Map<string, number>())
  ).map(([estado, total]) => ({ estado, total }))
  // La orden abierta: la elegida en la lista de la persona
  const ticketAbierto = todos.find((t) => t.id === seleccionado) ?? reciente

  const idAbierto = ticketAbierto?.id ?? null
  useEffect(() => {
    if (idAbierto === null) return
    let vigente = true
    window.api
      // Consulta es solo para ver (2026-11-27): la hoja sin campos para escribir
      .vistaOrdenes([idAbierto], false)
      .then((html) => vigente && setHojaAbierta({ id: idAbierto, html }))
      .catch((err) => vigente && setError(`No se pudo mostrar la hoja: ${limpiarError(err)}`))
    return () => {
      vigente = false
    }
  }, [idAbierto])

  function cerrarOrden(): void {
    setSeleccionado(null)
    setReciente(null)
  }

  // Ventana "¿Que ordenes desea imprimir?": empieza con todas las de la lista marcadas
  function abrirElegir(): void {
    setElegidos(tickets.map((t) => t.id))
    setEligiendo(true)
  }

  // Guarda las ordenes en un PDF (una por hoja, con el formato de la hoja impresa) y ofrece abrirlo
  // para verlas e imprimirlas
  // Primero se muestra la hoja, para escribir en ella los nombres del supervisor y del jefe
  function imprimir(ids: number[]): void {
    setVistaHtml(null)
    setFirmasPara(ids)
    window.api
      .vistaOrdenes(ids, false)
      .then(setVistaHtml)
      .catch((err) => {
        setFirmasPara(null)
        aviso.error(`No se pudo mostrar la hoja: ${limpiarError(err)}`)
      })
  }

  async function guardarOrdenes(ids: number[]): Promise<void> {
    const elegidas: FirmasOrden = {
      supervisor: firmas.supervisor.trim(),
      supervisorCi: firmas.supervisorCi,
      jefe: firmas.jefe.trim(),
      jefeCi: firmas.jefeCi,
      porTicket: firmas.porTicket
    }
    setFirmasPara(null)
    setImprimiendo(true)
    try {
      const ruta = await window.api.ordenesPdf(ids, elegidas)
      // null: se cancelo la ventana de guardar
      if (!ruta) return
      // No se abre solo: el aviso da la opcion "Abrir" para verlo e imprimirlo
      aviso.success({
        content: (
          <>
            {ids.length === 1
              ? 'Orden de trabajo guardada.'
              : `${ids.length} órdenes de trabajo guardadas.`}{' '}
            <Button type="link" size="small" onClick={() => window.api.abrirArchivo(ruta)}>
              Abrir
            </Button>
          </>
        ),
        duration: 10
      })
    } catch (err) {
      aviso.error(`No se pudo imprimir: ${limpiarError(err)}`)
    } finally {
      setImprimiendo(false)
    }
  }

  // La lista solo muestra N.º, fecha y estado (igual que Modificacion): el problema,
  // el equipo, la categoria, el tecnico y todo lo demas se ve al abrir la orden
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
    {
      title: 'Estado',
      dataIndex: 'estado',
      align: 'center',
      // Debajo, donde esta el equipo (para no confundir "sin equipo" con "ya se lo llevo")
      render: (estado: string, t: TicketConsulta) => (
        <>
          <Tag color={colorEstado(estado)}>
            {estado}
            {/* Siendo atendido: con el tecnico, como en Atencion (2026-12-03) */}
            {t.estadoId === ESTADOS.EN_PROCESO && t.tecnico && ` POR ${t.tecnico.toUpperCase()}`}
          </Tag>
          <LineaEquipo ticket={t} />
        </>
      )
    },
    {
      title: 'Acciones',
      key: 'opciones',
      width: 110,
      align: 'center',
      render: (_: unknown, t: TicketConsulta) => (
        <Space size={4}>
          <BotonConAyuda
            ayuda="Abre la hoja de trabajo de este ticket para consultar sus datos."
            className="boton-opcion opcion-ver"
            type="text"
            icon={<FileTextOutlined />}
            aria-label={`Ver la orden ${numeroTicket(t)}`}
            onClick={() => setSeleccionado(t.id)}
          />

          <BotonConAyuda
            ayuda="Permite guardar en PDF la orden de trabajo de este ticket para imprimirla."
            className="boton-opcion opcion-imprimir"
            type="text"
            icon={<PrinterOutlined />}
            aria-label={`Imprimir la orden ${numeroTicket(t)}`}
            disabled={imprimiendo}
            onClick={() => imprimir([t.id])}
          />
        </Space>
      )
    }
  ]

  return (
    <>
      {/* Orden de trabajo abierta: reemplaza a la lista */}
      {contextoAviso}
      {ticketAbierto && (
        // La orden abierta se ve como la hoja que se imprime (pedido de Rosa, 2026-11-25). Solo para
        // ver (2026-11-27): las firmas salen de Firmas de la orden; escribir sobre la hoja, en Modificacion
        <div className="vista-orden-consulta">
          <div className="acciones-orden-consulta">
            <BotonVolver texto="Volver a la lista" onClick={cerrarOrden} />
            <Space wrap>
              {!listas && (
                <Typography.Text type="secondary">
                  Corrija la C.I. en rojo de las firmas: no es válida.
                </Typography.Text>
              )}
              <BotonConAyuda
                ayuda={'Guarda la orden de trabajo en un archivo PDF que podrá abrir e imprimir.'}
                type="primary"
                icon={<PrinterOutlined />}
                loading={imprimiendo}
                disabled={!listas}
                onClick={() => void guardarOrdenes([ticketAbierto.id])}
              >
                Imprimir orden
              </BotonConAyuda>
            </Space>
          </div>
          <div className="vista-hoja-trabajo vista-hoja-abierta">
            {hojaAbierta?.id === ticketAbierto.id ? (
              <VistaOrdenes
                html={hojaAbierta.html}
                firmas={firmas}
                onCambio={setFirmas}
                onCampos={setCamposTecnico}
              />
            ) : (
              <div style={{ padding: 40, textAlign: 'center' }}>Preparando la hoja...</div>
            )}
          </div>
        </div>
      )}

      {/* La busqueda solo se oculta: al volver sigue lo que se escribio, con sus filtros */}
      <Card
        title={<TituloWidget icono={<SearchOutlined />}>Consulta de tickets</TituloWidget>}
        style={{ display: ticketAbierto ? 'none' : undefined }}
      >
        <Modal
          title="¿Qué órdenes de trabajo desea imprimir?"
          open={eligiendo}
          okText={
            elegidos.length === 1 ? 'Imprimir 1 orden' : `Imprimir ${elegidos.length} órdenes`
          }
          cancelText="Cancelar"
          okButtonProps={{ icon: <PrinterOutlined />, disabled: elegidos.length === 0 }}
          onOk={() => {
            setEligiendo(false)
            void imprimir(elegidos)
          }}
          onCancel={() => setEligiendo(false)}
        >
          <Checkbox
            checked={elegidos.length === tickets.length}
            indeterminate={elegidos.length > 0 && elegidos.length < tickets.length}
            onChange={(e) => setElegidos(e.target.checked ? tickets.map((t) => t.id) : [])}
            style={{ marginBottom: 12, fontWeight: 'bold' }}
          >
            Todas ({tickets.length})
          </Checkbox>

          {/* El PDF se arma despues de confirmar; aqui se dice en claro que va a llevar, separado
              por estado, para no descubrirlo al abrir el archivo ya impreso */}
          {elegidos.length > 0 ? (
            <div style={{ marginBottom: 8, maxWidth: 520 }}>
              <Typography.Text strong>
                Se van a imprimir {elegidos.length} orden{elegidos.length === 1 ? '' : 'es'}.
              </Typography.Text>{' '}
              {resumenElegidos.map(({ estado, total }) => (
                <Tag key={estado} color={colorEstado(estado)} style={{ marginTop: 4 }}>
                  {estado} × {total}
                </Tag>
              ))}
            </div>
          ) : (
            <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
              No ha escogido ninguna orden.
            </Typography.Text>
          )}
          {/* Eleccion rapida por grupos: no hay que marcar casilla a casilla */}
          <Space style={{ marginBottom: 12 }} size="small">
            <Button
              size="small"
              onClick={() => setElegidos(tickets.map((t) => t.id))}
              disabled={elegidos.length === tickets.length}
            >
              Todas
            </Button>
            <BotonConAyuda
              ayuda="Marca para impresión las órdenes abiertas de esta lista; no las abre ni cambia su estado."
              size="small"
              onClick={() =>
                setElegidos(
                  tickets
                    .filter(
                      (t) =>
                        t.estadoId === ESTADOS.PENDIENTE ||
                        t.estadoId === ESTADOS.EN_PROCESO ||
                        t.estadoId === ESTADOS.EN_ESPERA
                    )
                    .map((t) => t.id)
                )
              }
            >
              Solo abiertas
            </BotonConAyuda>
            <BotonConAyuda
              ayuda="Marca para impresión las órdenes cerradas de esta lista; no cierra ningún ticket."
              size="small"
              onClick={() =>
                setElegidos(
                  tickets
                    .filter(
                      (t) =>
                        t.estadoId === ESTADOS.SOLUCIONADO ||
                        t.estadoId === ESTADOS.ARCHIVADO ||
                        t.estadoId === ESTADOS.ANULADO ||
                        t.estadoId === ESTADOS.NO_SOLUCIONADO
                    )
                    .map((t) => t.id)
                )
              }
            >
              Solo cerradas
            </BotonConAyuda>
          </Space>

          <Checkbox.Group
            value={elegidos}
            onChange={(valores) => setElegidos(valores as number[])}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              maxHeight: 360,
              overflowY: 'auto'
            }}
          >
            {tickets.map((t) => (
              <Checkbox key={t.id} value={t.id}>
                <b>N.º {numeroTicket(t)}</b> · {fechaHora(t.creadoEn)} ·{' '}
                <Tag color={colorEstado(t.estado)}>{t.estado}</Tag>
                <Typography.Text type="secondary" ellipsis style={{ maxWidth: 220 }}>
                  {t.descripcion}
                </Typography.Text>
              </Checkbox>
            ))}
          </Checkbox.Group>
        </Modal>
        <Modal
          title="Hoja de trabajo: así se imprime"
          open={firmasPara !== null}
          width={860}
          centered
          okText={
            firmasPara && firmasPara.length > 1
              ? `Imprimir ${firmasPara.length} órdenes`
              : 'Imprimir'
          }
          cancelText="Cancelar"
          okButtonProps={{
            icon: <PrinterOutlined />,
            disabled: !vistaHtml || !listas
          }}
          onOk={() => firmasPara && void guardarOrdenes(firmasPara)}
          onCancel={() => setFirmasPara(null)}
          destroyOnHidden
        >
          {!listas ? (
            <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
              {
                'Hay una C.I. en rojo en las firmas: corríjala o bórrela para imprimir. Lo que quede vacío sale con la línea para firmar a mano.'
              }
            </Typography.Paragraph>
          ) : null}
          <div className="vista-hoja-trabajo">
            {vistaHtml ? (
              <VistaOrdenes
                html={vistaHtml}
                firmas={firmas}
                onCambio={setFirmas}
                onCampos={setCamposTecnico}
              />
            ) : (
              <div style={{ padding: 40, textAlign: 'center' }}>Preparando la hoja...</div>
            )}
          </div>
        </Modal>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

        {/* 1. El solicitante: la cedula y sus datos */}
        <Card
          type="inner"
          size="small"
          title={<TituloWidget icono={<UserOutlined />}>Solicitante</TituloWidget>}
          className="recuadro"
        >
          <Form layout="vertical" style={{ maxWidth: 480 }}>
            <Form.Item
              label="Buscar solicitante (cédula o apellidos)"
              style={{ marginBottom: persona ? 16 : 0 }}
            >
              <CampoCedula onPersona={alPersona} />
            </Form.Item>
          </Form>
          {persona && (
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label="Usuario" span={2}>
                {persona.grado} {persona.nombres}
              </Descriptions.Item>
              <Descriptions.Item label="Reparto">{persona.reparto}</Descriptions.Item>
              <Descriptions.Item label="Tickets">{todos.length}</Descriptions.Item>
            </Descriptions>
          )}
        </Card>

        {/* Mientras no se busca a nadie: los ultimos tickets, para abrir uno sin la cedula */}
        {!persona && <TicketsRecientes accion="ver" alElegir={setReciente} />}

        {persona && (
          <>
            {/* 2. Filtros de busqueda, sobre los tickets de la persona */}
            <Card
              type="inner"
              size="small"
              title={<TituloWidget icono={<FilterOutlined />}>Filtros de búsqueda</TituloWidget>}
              className="recuadro"
            >
              {/* Cuadricula de todo el ancho; en pantallas angostas se acomoda en filas */}
              <Form layout="vertical">
                <Row gutter={16} align="bottom">
                  <Col xs={24} sm={8} md={4}>
                    <Form.Item label="N.º de ticket" style={{ marginBottom: 0 }}>
                      <Input
                        value={numero}
                        onChange={(e) => setNumero(e.target.value.replace(/\D/g, '').slice(0, 7))}
                        placeholder="Ej. 7"
                        allowClear
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={16} md={9}>
                    <Form.Item label="Fecha de registro" style={{ marginBottom: 0 }}>
                      <DatePicker.RangePicker
                        style={{ width: '100%' }}
                        value={fechas}
                        onChange={(valor) => setFechas(valor)}
                        format="DD/MM/YYYY"
                        placeholder={['Desde', 'Hasta']}
                        allowEmpty={[true, true]}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} md={7}>
                    <Form.Item label="Estado" style={{ marginBottom: 0 }}>
                      <Select
                        value={estadoId}
                        onChange={setEstadoId}
                        options={OPCIONES_ESTADO}
                        placeholder="Todos"
                        allowClear
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12} md={4}>
                    <Button
                      block
                      onClick={() => {
                        setFechas(null)
                        setEstadoId(undefined)
                        setNumero('')
                      }}
                      disabled={!hayFiltros}
                    >
                      Limpiar filtros
                    </Button>
                  </Col>
                </Row>
              </Form>
            </Card>

            {/* 3. Resultados */}
            <Card
              type="inner"
              size="small"
              title={
                <TituloWidget
                  icono={<UnorderedListOutlined />}
                >{`Resultados (${tickets.length}${hayFiltros ? ` de ${todos.length}` : ''})`}</TituloWidget>
              }
              className="recuadro"
              // Imprime varias ordenes de esta lista: pregunta cuales (todas o las que se marquen)
              extra={
                <BotonConAyuda
                  ayuda="Imprimir varias órdenes de esta lista"
                  type="text"
                  className="boton-opcion opcion-resultados boton-encabezado"
                  icon={<PrinterOutlined />}
                  aria-label="Imprimir varias órdenes de trabajo"
                  loading={imprimiendo}
                  disabled={cargando || tickets.length === 0}
                  onClick={abrirElegir}
                />
              }
            >
              <SelectorReparto
                valor={vista.valor}
                cambiar={vista.cambiar}
                siglas={todos.map((t) => t.sigla)}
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

                    locale={{
                      emptyText:
                        todos.length === 0
                          ? 'Esta persona no tiene tickets.'
                          : 'No hay tickets con esos filtros.'
                    }}
                  />
                </div>
              ))}
            </Card>
          </>
        )}
      </Card>
    </>
  )
}

export default Consulta
