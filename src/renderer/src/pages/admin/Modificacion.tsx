import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Divider,
  Form,
  Input,
  message,
  Modal,
  Radio,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { ArrowLeftOutlined, EditOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import CampoPersonaEquipo, { type PersonaEquipo } from '../../components/CampoPersonaEquipo'
import SelectorTecnico from '../../components/SelectorTecnico'
import {
  ESTADOS,
  type Categoria,
  type EventoHistorial,
  type Persona,
  type TicketConsulta
} from '../../../../shared/tipos'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../utils/formato'
import { useSesion } from '../../utils/sesion'
import LineaEquipo from '../../components/LineaEquipo'

// Sigue el orden de la hoja "Orden de trabajo" de TIC DIRACE.
// - La orden se busca por cédula (Rosa, 2026-10-27): salen los tickets de esa persona, solo con
//   N.º, fecha y estado, y se elige uno con el icono del lápiz.
// - Mismo estilo que Consulta (ideas de Dennis, 2026-11-09): recuadros "Solicitante" y
//   "Resultados", columna "Opciones" con iconos y la tabla centrada.
// - En la orden (Christopher, migración 014): se corrige el "Trabajo realizado" (la solución) de los
//   SOLUCIONADOS, y se reactivan los ARCHIVADOS y los SOLUCIONADOS con el mismo número y un motivo.
// - De los SOLUCIONADOS también se corrige la categoría (Rosa, migración 038).

// Lo que aún no tiene dato se muestra con un guion
const oGuion = (texto: string | null): string => texto || '-'

function Modificacion(): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [aviso, contextoAviso] = message.useMessage()
  const sesion = useSesion()
  const [error, setError] = useState('')

  // Búsqueda por cédula (Rosa)
  const [persona, setPersona] = useState<Persona | null>(null)
  const [busqueda, setBusqueda] = useState<{ cedula: string; tickets: TicketConsulta[] } | null>(
    null
  )

  // Orden abierta, con su historial (solo para las fechas de inicio y culminación)
  const [orden, setOrden] = useState<TicketConsulta | null>(null)
  const [eventos, setEventos] = useState<EventoHistorial[]>([])
  const [trabajo, setTrabajo] = useState('')
  // Categoría de la orden y las vigentes para elegir (038)
  const [categoriaId, setCategoriaId] = useState<number | undefined>()
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [guardando, setGuardando] = useState(false)
  // Ventana Reactivar
  const [reactivando, setReactivando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [tecnicoId, setTecnicoId] = useState<number | undefined>()
  // Quién trae de nuevo el equipo, con su cédula (025). null mientras falte algo.
  const [entregado, setEntregado] = useState<PersonaEquipo | null>(null)
  const [modelo, setModelo] = useState('')
  const [enviando, setEnviando] = useState(false)
  // Si dejó o no el equipo en TICs (039): lo elegido, quién lo deja y el modelo
  const [dejoEquipo, setDejoEquipo] = useState(false)
  const [dejaEquipo, setDejaEquipo] = useState<PersonaEquipo | null>(null)
  const [modeloEquipo, setModeloEquipo] = useState('')
  const [recibe, setRecibe] = useState<{ permitido: boolean; dias: number } | null>(null)

  // CampoCedula avisa con la persona encontrada, o null si la cédula cambia o no consta
  const alPersona = useCallback((p: Persona | null) => setPersona(p), [])
  const cedula = persona?.cedula ?? null

  // Tickets de la persona. Se repite cuando cualquier PC registra o cambia un ticket.
  useEffect(() => {
    if (!cedula) return
    let vigente = true
    const cargarLista = (): void => {
      window.api
        .ticketsDePersona(cedula)
        .then((tickets) => {
          if (!vigente) return
          setBusqueda({ cedula, tickets })
          setError('')
        })
        .catch((err) => vigente && setError(`No se pudo buscar: ${limpiarError(err)}`))
    }
    cargarLista()
    const dejarDeEscuchar = window.api.alCambiarTickets(cargarLista)
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [cedula])

  // Si hoy se reciben equipos: en los últimos días del año no (031), igual que en Altas
  useEffect(() => {
    window.api
      .recibeEquipos()
      .then(setRecibe)
      .catch(() => setRecibe(null))
  }, [])

  // Las categorías vigentes, para corregir la de un solucionado
  useEffect(() => {
    window.api
      .listarCategorias()
      .then(setCategorias)
      .catch(() => setCategorias([]))
  }, [])

  const tickets = cedula && busqueda?.cedula === cedula ? busqueda.tickets : []
  const cargando = cedula !== null && busqueda?.cedula !== cedula && !error

  // Trae la orden de la base (y su historial)
  const cargar = useCallback(async (id: number): Promise<void> => {
    const encontrada = await window.api.obtenerOrden(id)
    setOrden(encontrada)
    setTrabajo(encontrada?.solucion ?? '')
    setCategoriaId(encontrada?.categoriaId ?? undefined)
    setDejoEquipo(!!encontrada?.equipoRecibidoEn)
    setDejaEquipo(null)
    setModeloEquipo('')
    setEventos(encontrada ? await window.api.historialTicket(id) : [])
  }, [])

  function abrirOrden(id: number): void {
    cargar(id).catch((err) => setError(`No se pudo abrir la orden: ${limpiarError(err)}`))
  }

  // Si otra PC cambia la orden abierta, se vuelve a traer
  useEffect(() => {
    if (!orden) return
    const id = orden.id
    return window.api.alCambiarTickets(() => {
      cargar(id).catch(() => {})
    })
  }, [orden, cargar])

  // Vuelve a la búsqueda: sigue la misma persona con su lista
  function volver(): void {
    setOrden(null)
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
    // La lista solo muestra N.º, fecha y estado (pedido de Rosa): lo demás se ve al entrar a la
    // orden con el lápiz
    {
      title: 'Estado',
      dataIndex: 'estado',
      align: 'center',
      // Debajo, dónde está el equipo (para no confundir "sin equipo" con "ya se lo llevó")
      render: (estado: string, t: TicketConsulta) => (
        <>
          <Tag color={colorEstado(estado)}>{estado}</Tag>
          <LineaEquipo ticket={t} />
        </>
      )
    },
    {
      title: 'Opciones',
      key: 'opciones',
      width: 100,
      align: 'center',
      render: (_: unknown, t: TicketConsulta) => (
        <Tooltip title="Modificar la orden">
          <Button
            className="boton-opcion opcion-editar"
            type="text"
            icon={<EditOutlined />}
            aria-label={`Modificar la orden ${numeroTicket(t)}`}
            onClick={() => abrirOrden(t.id)}
          />
        </Tooltip>
      )
    }
  ]

  // La orden de trabajo abierta, con lo que se puede corregir y reactivar
  function vistaOrden(o: TicketConsulta): React.JSX.Element {
    const n = numeroTicket(o)
    const solucionado = o.estadoId === ESTADOS.SOLUCIONADO
    // Abierto: todavía no se soluciona; se le puede poner la categoría (038)
    const abierto = (
      [ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA] as number[]
    ).includes(o.estadoId)
    const sePuedeReactivar = solucionado || o.estadoId === ESTADOS.ARCHIVADO
    // Si dejó o no el equipo en TICs se corrige solo en PENDIENTE o EN PROCESO (039)
    const corrigeEquipo = ([ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO] as number[]).includes(o.estadoId)
    const teniaEquipo = !!o.equipoRecibidoEn
    const equipoCambio = dejoEquipo !== teniaEquipo
    const equipoCompleto = !dejoEquipo || (!!dejaEquipo && modeloEquipo.trim() !== '')
    // El equipo ya salió de TICs (devuelto o entregado): para reactivar, la persona lo trae de nuevo
    const equipoAfuera = !!o.equipoRecibidoEn && !!o.equipoDevueltoEn
    const sinTecnico = o.tecnicoId === null
    const trabajoCambio = trabajo.trim() !== (o.solucion ?? '').trim()
    const categoriaCambio = categoriaId !== (o.categoriaId ?? undefined)
    const hayCambio = trabajoCambio || categoriaCambio
    const nombreCategoria = (id: number | undefined): string =>
      categorias.find((c) => c.id === id)?.nombre ?? o.categoria ?? '-'
    // Las vigentes; si la orden tiene una que ya no se usa (como Mantenimiento), se muestra aparte
    // y no se puede volver a elegir
    const opcionesCategoria = [
      ...categorias.map((c) => ({ value: c.id, label: c.nombre })),
      ...(o.categoriaId && !categorias.some((c) => c.id === o.categoriaId)
        ? [{ value: o.categoriaId, label: `${o.categoria} (ya no se usa)`, disabled: true }]
        : [])
    ]
    // Inicio: la primera vez que el técnico lo tomó; culminación: la última vez que se cerró
    const inicio = eventos.find((e) => e.estado === 'EN PROCESO')?.fecha
    const culminacion =
      solucionado || o.estadoId === ESTADOS.ANULADO
        ? [...eventos].reverse().find((e) => e.estado === 'SOLUCIONADO' || e.estado === 'ANULADO')
            ?.fecha
        : undefined

    function guardarTrabajo(): void {
      modal.confirm({
        title: `¿Guardar los cambios de la orden N.º ${n}?`,
        width: 560,
        content: (
          <>
            {categoriaCambio && (
              <p>
                <b>Categoría:</b> {nombreCategoria(o.categoriaId ?? undefined)} →{' '}
                {nombreCategoria(categoriaId)}
              </p>
            )}
            {trabajoCambio && (
              <>
                <p>
                  <b>Trabajo realizado antes:</b> {o.solucion}
                </p>
                <p>
                  <b>Trabajo realizado después:</b> {trabajo.trim()}
                </p>
              </>
            )}
            <Typography.Text type="secondary">
              La corrección queda en el historial con lo anterior y lo nuevo.
            </Typography.Text>
          </>
        ),
        okText: 'Sí, guardar',
        cancelText: 'Revisar',
        onOk: async () => {
          setGuardando(true)
          try {
            await window.api.corregirTrabajo(o.id, trabajo, categoriaId as number)
            aviso.success(
              trabajoCambio && categoriaCambio
                ? 'Trabajo realizado y categoría corregidos'
                : categoriaCambio
                  ? 'Categoría corregida'
                  : 'Trabajo realizado corregido'
            )
          } catch (err) {
            aviso.error(limpiarError(err))
          } finally {
            setGuardando(false)
            await cargar(o.id).catch(() => {})
          }
        }
      })
    }

    // Abierto: el trabajo realizado se va anotando antes de solucionar (Rosa, 2026-11-11)
    function guardarTrabajoAbierto(): void {
      modal.confirm({
        title: `¿Guardar el trabajo realizado de la orden N.º ${n}?`,
        width: 560,
        content: (
          <>
            <p>
              <b>Antes:</b> {o.solucion || 'sin anotar'}
            </p>
            <p>
              <b>Ahora:</b> {trabajo.trim() || 'sin anotar (se borra)'}
            </p>
            <Typography.Text type="secondary">
              El cambio queda en el historial. Al solucionar en Atención técnica, la solución
              empieza con este texto.
            </Typography.Text>
          </>
        ),
        okText: 'Sí, guardar',
        cancelText: 'Revisar',
        onOk: async () => {
          setGuardando(true)
          try {
            await window.api.anotarTrabajo(o.id, trabajo.trim())
            aviso.success('Trabajo realizado guardado')
          } catch (err) {
            aviso.error(limpiarError(err))
          } finally {
            setGuardando(false)
            await cargar(o.id).catch(() => {})
          }
        }
      })
    }

    function guardarEquipo(): void {
      modal.confirm({
        title: `¿Guardar el equipo de la orden N.º ${n}?`,
        width: 520,
        content: (
          <>
            <p>
              <b>Equipo en TICs:</b> de {teniaEquipo ? 'Sí' : 'No'} a {dejoEquipo ? 'Sí' : 'No'}
            </p>
            {dejoEquipo ? (
              <p>
                Lo deja {dejaEquipo?.nombre} (C.I. {dejaEquipo?.cedula}), modelo{' '}
                {modeloEquipo.trim()}. El plazo de {recibe?.dias ?? 7} días para solucionarlo
                empieza ahora.
              </p>
            ) : (
              <p>Se borran quién dejó el equipo, su cédula y el modelo.</p>
            )}
            <Typography.Text type="secondary">El cambio queda en el historial.</Typography.Text>
          </>
        ),
        okText: 'Sí, guardar',
        cancelText: 'Revisar',
        onOk: async () => {
          setGuardando(true)
          try {
            await window.api.cambiarEquipoEnTics(
              o.id,
              dejoEquipo && dejaEquipo
                ? {
                    entregadoPor: dejaEquipo.nombre,
                    entregadoCedula: dejaEquipo.cedula,
                    modelo: modeloEquipo.trim()
                  }
                : null
            )
            aviso.success('Equipo guardado')
          } catch (err) {
            aviso.error(limpiarError(err))
          } finally {
            setGuardando(false)
            await cargar(o.id).catch(() => {})
          }
        }
      })
    }

    function guardarCategoria(): void {
      modal.confirm({
        title: `¿Guardar la categoría de la orden N.º ${n}?`,
        content: (
          <>
            <p>
              <b>Categoría:</b>{' '}
              {o.categoriaId ? nombreCategoria(o.categoriaId) : 'sin categoría todavía'} →{' '}
              {nombreCategoria(categoriaId)}
            </p>
            <Typography.Text type="secondary">El cambio queda en el historial.</Typography.Text>
          </>
        ),
        okText: 'Sí, guardar',
        cancelText: 'Revisar',
        onOk: async () => {
          setGuardando(true)
          try {
            await window.api.ponerCategoria(o.id, categoriaId as number)
            aviso.success('Categoría guardada')
          } catch (err) {
            aviso.error(limpiarError(err))
          } finally {
            setGuardando(false)
            await cargar(o.id).catch(() => {})
          }
        }
      })
    }

    function abrirReactivar(): void {
      setMotivo('')
      // Si el ticket no tiene técnico, se propone el que entró a la app (se puede cambiar)
      setTecnicoId(sesion?.rol === 'tecnico' ? sesion.id : undefined)
      // Casi siempre lo trae el mismo solicitante (lo propone CampoPersonaEquipo) y es el mismo equipo
      setEntregado(null)
      setModelo(o.equipoModelo ?? '')
      setReactivando(true)
    }

    async function reactivar(): Promise<void> {
      setEnviando(true)
      try {
        await window.api.reactivarTicket(o.id, {
          motivo,
          tecnicoId: sinTecnico ? (tecnicoId ?? null) : null,
          entregadoPor: equipoAfuera ? (entregado?.nombre ?? null) : null,
          entregadoCedula: equipoAfuera ? (entregado?.cedula ?? null) : null,
          modelo: equipoAfuera ? modelo : null
        })
        aviso.success(`Orden N.º ${n} reactivada: ahora está EN PROCESO en Atención`)
        setReactivando(false)
      } catch (err) {
        aviso.error(limpiarError(err))
      } finally {
        setEnviando(false)
        await cargar(o.id).catch(() => {})
      }
    }

    return (
      <>
        <Card
          title={`Orden de trabajo N.º ${n}`}
          extra={
            <Button icon={<ArrowLeftOutlined />} onClick={volver}>
              Buscar otra orden
            </Button>
          }
          style={{ maxWidth: 760, margin: '0 auto' }}
        >
          <Descriptions
            title="Identificación del usuario solicitante"
            bordered
            size="small"
            column={{ xs: 1, sm: 2 }}
            extra={<Tag color={colorEstado(o.estado)}>{o.estado}</Tag>}
          >
            <Descriptions.Item label="Usuario" span={2}>
              {o.solicitante}
            </Descriptions.Item>
            <Descriptions.Item label="Cédula" span={2}>
              {o.cedula}
            </Descriptions.Item>
            <Descriptions.Item label="Dirección / Dpto.">{o.reparto}</Descriptions.Item>
            <Descriptions.Item label="Teléfono">{o.telefono}</Descriptions.Item>
            <Descriptions.Item label="Fecha">
              {dayjs(o.creadoEn).format('DD/MM/YYYY')}
            </Descriptions.Item>
            <Descriptions.Item label="Hora">{dayjs(o.creadoEn).format('HH:mm')}</Descriptions.Item>
            <Descriptions.Item label="Requerimiento / Reporte de falla" span={2}>
              {o.descripcion}
            </Descriptions.Item>
          </Descriptions>

          <Descriptions
            title="Mantenimiento TIC DIRACE"
            bordered
            size="small"
            column={{ xs: 1, sm: 2 }}
            style={{ marginTop: 24 }}
          >
            <Descriptions.Item label="Técnico designado" span={2}>
              {oGuion(o.tecnico)}
            </Descriptions.Item>
            <Descriptions.Item label="Fecha de inicio">
              {inicio ? fechaHora(inicio) : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Fecha de culminación">
              {culminacion ? fechaHora(culminacion) : '-'}
            </Descriptions.Item>
          </Descriptions>

          {/* Categoría y trabajo realizado: se corrigen solo en los solucionados */}
          {solucionado ? (
            <>
              <Form layout="vertical" style={{ marginTop: 24 }}>
                <Form.Item label="Categoría" required>
                  <Select
                    value={categoriaId}
                    onChange={setCategoriaId}
                    placeholder="¿De qué tipo fue el problema?"
                    options={opcionesCategoria}
                  />
                </Form.Item>
                <Form.Item label="Trabajo realizado" required>
                  <Input.TextArea
                    value={trabajo}
                    onChange={(e) => setTrabajo(e.target.value)}
                    autoSize={{ minRows: 3 }}
                    placeholder="Ej.: se cambió el tóner y se imprimió una página de prueba"
                  />
                </Form.Item>
              </Form>
              <Space>
                <Button
                  type="primary"
                  disabled={
                    !hayCambio || !trabajo.trim() || !categorias.some((c) => c.id === categoriaId)
                  }
                  loading={guardando}
                  onClick={guardarTrabajo}
                >
                  Guardar cambios
                </Button>
                <Button
                  disabled={!hayCambio}
                  onClick={() => {
                    setTrabajo(o.solucion ?? '')
                    setCategoriaId(o.categoriaId ?? undefined)
                  }}
                >
                  Cancelar
                </Button>
              </Space>
            </>
          ) : abierto ? (
            // Abierto: se pone o cambia la categoría antes de solucionarlo (Rosa, 038)
            <>
              <Form layout="vertical" style={{ marginTop: 24 }}>
                <Form.Item label="Categoría">
                  <Select
                    value={categoriaId}
                    onChange={setCategoriaId}
                    placeholder="¿De qué tipo es el problema?"
                    options={opcionesCategoria}
                  />
                </Form.Item>
              </Form>
              <Space>
                <Button
                  type="primary"
                  disabled={!categoriaCambio || !categorias.some((c) => c.id === categoriaId)}
                  loading={guardando}
                  onClick={guardarCategoria}
                >
                  Guardar categoría
                </Button>
                <Button
                  disabled={!categoriaCambio}
                  onClick={() => setCategoriaId(o.categoriaId ?? undefined)}
                >
                  Cancelar
                </Button>
              </Space>

              <Divider titlePlacement="start">Trabajo realizado</Divider>
              <Form layout="vertical">
                <Form.Item extra="Se puede ir anotando mientras el ticket está abierto. Al solucionarlo en Atención técnica, la solución empieza con este texto.">
                  <Input.TextArea
                    value={trabajo}
                    onChange={(e) => setTrabajo(e.target.value)}
                    autoSize={{ minRows: 3 }}
                    placeholder="Ej.: se revisó la fuente de poder; falta el repuesto"
                  />
                </Form.Item>
              </Form>
              <Space>
                <Button
                  type="primary"
                  disabled={!trabajoCambio}
                  loading={guardando}
                  onClick={guardarTrabajoAbierto}
                >
                  Guardar trabajo
                </Button>
                <Button disabled={!trabajoCambio} onClick={() => setTrabajo(o.solucion ?? '')}>
                  Cancelar
                </Button>
              </Space>

              {corrigeEquipo && (
                <>
                  <Divider titlePlacement="start">Equipo en TICs</Divider>
                  <Form layout="vertical">
                    <Form.Item
                      label="¿Dejó el equipo en TICs?"
                      extra={
                        recibe && !recibe.permitido && !teniaEquipo
                          ? `En los últimos ${recibe.dias} días del año no se reciben equipos.`
                          : undefined
                      }
                    >
                      <Radio.Group
                        value={dejoEquipo}
                        onChange={(e) => setDejoEquipo(e.target.value)}
                        options={[
                          {
                            value: true,
                            label: 'Sí, lo dejó',
                            disabled: !teniaEquipo && recibe?.permitido === false
                          },
                          { value: false, label: 'No lo dejó' }
                        ]}
                      />
                    </Form.Item>
                    {dejoEquipo && !teniaEquipo && (
                      <>
                        <Form.Item label="Quién deja el equipo" required>
                          <CampoPersonaEquipo
                            solicitante={{ cedula: o.cedula, nombre: o.solicitante }}
                            onChange={setDejaEquipo}
                          />
                        </Form.Item>
                        <Form.Item label="Modelo del equipo" required>
                          <Input
                            value={modeloEquipo}
                            onChange={(e) => setModeloEquipo(e.target.value)}
                            placeholder="Por ejemplo: HP ProDesk 400"
                            maxLength={120}
                          />
                        </Form.Item>
                      </>
                    )}
                  </Form>
                  <Space>
                    <Button
                      type="primary"
                      disabled={!equipoCambio || !equipoCompleto}
                      loading={guardando}
                      onClick={guardarEquipo}
                    >
                      Guardar equipo
                    </Button>
                    <Button disabled={!equipoCambio} onClick={() => setDejoEquipo(teniaEquipo)}>
                      Cancelar
                    </Button>
                  </Space>
                </>
              )}
            </>
          ) : (
            <Alert
              type="info"
              showIcon
              style={{ marginTop: 24 }}
              title="La categoría y el trabajo realizado se corrigen en los tickets solucionados, y la categoría también en los abiertos."
            />
          )}

          {sePuedeReactivar && (
            <>
              <Divider titlePlacement="start">Reactivar</Divider>
              <Typography.Paragraph type="secondary">
                {solucionado
                  ? 'Si el problema volvió a aparecer, el ticket vuelve a EN PROCESO con el mismo número.'
                  : 'El ticket archivado vuelve a EN PROCESO con el mismo número.'}
              </Typography.Paragraph>
              <Button onClick={abrirReactivar}>Reactivar orden</Button>
            </>
          )}
        </Card>

        <Modal
          open={reactivando}
          title={`Reactivar la orden N.º ${n}`}
          okText="Reactivar"
          cancelText="Volver"
          okButtonProps={{
            disabled:
              !motivo.trim() ||
              (sinTecnico && !tecnicoId) ||
              (equipoAfuera && (entregado === null || !modelo.trim())),
            loading: enviando
          }}
          onCancel={() => setReactivando(false)}
          onOk={reactivar}
          destroyOnHidden
        >
          <Form layout="vertical">
            <Form.Item label="¿Por qué se reactiva?" required>
              <Input.TextArea
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                autoSize={{ minRows: 2 }}
                placeholder={
                  solucionado ? 'Ej.: la impresora volvió a fallar' : 'Ej.: llegó el repuesto'
                }
              />
            </Form.Item>
            {sinTecnico && (
              <Form.Item label="Técnico que lo atiende" required>
                <SelectorTecnico
                  value={tecnicoId}
                  onChange={setTecnicoId}
                  alError={(m) => aviso.error(limpiarError(m))}
                />
              </Form.Item>
            )}
            {/* El equipo ya salió de TICs: la persona lo trae de nuevo, como en Altas */}
            {equipoAfuera && (
              <>
                <Form.Item
                  label="¿Quién trae el equipo?"
                  required
                  extra="El equipo ya se había entregado. Si lo trae otra persona, escriba su cédula."
                >
                  <CampoPersonaEquipo
                    inicial={{ cedula: o.cedula, nombre: '' }}
                    solicitante={{ cedula: o.cedula, nombre: o.solicitante }}
                    onChange={setEntregado}
                  />
                </Form.Item>
                <Form.Item label="Modelo del equipo" required>
                  <Input
                    value={modelo}
                    onChange={(e) => setModelo(e.target.value)}
                    maxLength={120}
                  />
                </Form.Item>
              </>
            )}
            <Typography.Text type="secondary">
              {o.equipoRecibidoEn
                ? 'El equipo queda en TICs y el plazo de 7 días empieza de nuevo desde ahora.'
                : 'No se dejó equipo en TICs: el ticket no tiene plazo.'}
            </Typography.Text>
          </Form>
        </Modal>
      </>
    )
  }

  // Paso 1: buscar por cédula la orden que se quiere modificar.
  // Mientras se ve la orden, la búsqueda solo se oculta: al volver sigue la misma cédula.
  return (
    <>
      {contextoModal}
      {contextoAviso}
      {orden && vistaOrden(orden)}
      <Card
        title="Modificación de órdenes de trabajo"
        style={{ display: orden ? 'none' : undefined }}
      >
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

        {/* Por cédula: los tickets de esa persona, para elegir cuál modificar */}
        <Card type="inner" size="small" title="Solicitante" className="recuadro">
          <Form layout="vertical" style={{ maxWidth: 420, margin: '0 auto' }}>
            <Form.Item label="Cédula del solicitante" style={{ marginBottom: persona ? 16 : 0 }}>
              <CampoCedula onPersona={alPersona} />
            </Form.Item>
          </Form>
          {persona && (
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label="Usuario" span={2}>
                {persona.grado} {persona.nombres}
              </Descriptions.Item>
              <Descriptions.Item label="Reparto">{persona.reparto}</Descriptions.Item>
              <Descriptions.Item label="Tickets">{tickets.length}</Descriptions.Item>
            </Descriptions>
          )}
        </Card>

        {persona && (
          <Card
            type="inner"
            size="small"
            title={`Resultados (${tickets.length})`}
            className="recuadro"
          >
            <Table
              rowKey="id"
              size="middle"
              loading={cargando}
              dataSource={tickets}
              columns={columnas}
              pagination={{ pageSize: 15, hideOnSinglePage: true }}
              tableLayout="fixed"

              locale={{ emptyText: 'Esta persona no tiene tickets.' }}
            />
          </Card>
        )}
      </Card>
    </>
  )
}

export default Modificacion
