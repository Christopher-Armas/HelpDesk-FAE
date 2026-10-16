import { useEffect, useState } from 'react'
import {
  Button,
  Checkbox,
  Descriptions,
  Divider,
  Drawer,
  Empty,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Tag,
  Typography,
  message
} from 'antd'
import dayjs from 'dayjs'
import {
  ESTADOS,
  type Categoria,
  type EventoHistorial,
  type Tecnico,
  type TicketAtencion
} from '../../../shared/tipos'
import { limpiarError, numeroTicket, semaforo } from '../utils/formato'

type Accion = 'tomar' | 'solucionar' | 'espera'

interface Props {
  ticket: TicketAtencion | null
  diasEspera: number
  alCerrar: () => void
  // Vuelve a cargar la bandeja después de cada acción
  alCambiar: () => Promise<void>
}

const colorEstado: Record<number, string> = {
  [ESTADOS.PENDIENTE]: 'blue',
  [ESTADOS.EN_PROCESO]: 'processing',
  [ESTADOS.EN_ESPERA]: 'gold',
  [ESTADOS.ARCHIVADO]: 'default',
  [ESTADOS.SOLUCIONADO]: 'green',
  [ESTADOS.ANULADO]: 'red'
}

const fecha = (f: string): string => dayjs(f).format('DD/MM/YYYY HH:mm')

// Panel a la derecha con el detalle del ticket, los botones según su estado y su historial
function PanelTicket({ ticket, diasEspera, alCerrar, alCambiar }: Props): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [aviso, contextoAviso] = message.useMessage()
  const [historial, setHistorial] = useState<{ id: number; eventos: EventoHistorial[] } | null>(
    null
  )
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [accion, setAccion] = useState<Accion | null>(null)
  const [enviando, setEnviando] = useState(false)
  // Datos de los formularios de las acciones
  const [tecnicoId, setTecnicoId] = useState<number | undefined>()
  const [categoriaId, setCategoriaId] = useState<number | undefined>()
  const [falla, setFalla] = useState('')
  const [solucion, setSolucion] = useState('')
  const [motivo, setMotivo] = useState('')
  const [equipoEnTics, setEquipoEnTics] = useState(false)

  // Listas fijas: técnicos y categorías
  useEffect(() => {
    window.api
      .listarTecnicos()
      .then(setTecnicos)
      .catch(() => setTecnicos([]))
    window.api
      .listarCategorias()
      .then(setCategorias)
      .catch(() => setCategorias([]))
  }, [])

  // Historial del ticket abierto; se vuelve a pedir cada vez que el ticket cambia
  useEffect(() => {
    if (!ticket) return
    let vigente = true
    window.api
      .historialTicket(ticket.id)
      .then((eventos) => vigente && setHistorial({ id: ticket.id, eventos }))
      .catch(() => vigente && setHistorial({ id: ticket.id, eventos: [] }))
    return () => {
      vigente = false
    }
  }, [ticket])

  function abrir(nueva: Accion): void {
    setTecnicoId(ticket?.tecnicoId ?? undefined)
    setCategoriaId(undefined)
    setFalla('')
    setSolucion('')
    setMotivo('')
    setEquipoEnTics(false)
    setAccion(nueva)
  }

  async function ejecutar(trabajo: () => Promise<void>, exito: string): Promise<void> {
    setEnviando(true)
    try {
      await trabajo()
      aviso.success(exito)
      setAccion(null)
    } catch (err) {
      aviso.error(limpiarError(err))
    } finally {
      setEnviando(false)
      await alCambiar()
    }
  }

  function confirmar(
    titulo: string,
    texto: string,
    trabajo: () => Promise<void>,
    exito: string
  ): void {
    modal.confirm({
      title: titulo,
      content: texto,
      okText: 'Sí',
      cancelText: 'No',
      onOk: () => ejecutar(trabajo, exito)
    })
  }

  if (!ticket)
    return (
      <>
        {contextoModal}
        {contextoAviso}
      </>
    )

  const n = numeroTicket(ticket.id)
  const pendiente = ticket.estadoId === ESTADOS.PENDIENTE
  const espera = ticket.estadoId === ESTADOS.EN_ESPERA ? semaforo(ticket, diasEspera) : null
  const eventos = historial?.id === ticket.id ? historial.eventos : []

  // Botones según el estado (los pasos permitidos de la migración 001)
  const botones: Record<number, React.JSX.Element> = {
    [ESTADOS.PENDIENTE]: (
      <>
        <Button type="primary" onClick={() => abrir('tomar')}>
          Tomar
        </Button>
        <Button onClick={() => abrir('solucionar')}>Solucionar (arreglo rápido)</Button>
      </>
    ),
    [ESTADOS.EN_PROCESO]: (
      <>
        <Button type="primary" onClick={() => abrir('solucionar')}>
          Solucionar
        </Button>
        <Button onClick={() => abrir('espera')}>Poner en espera</Button>
      </>
    ),
    [ESTADOS.EN_ESPERA]: (
      <Button
        type="primary"
        onClick={() =>
          confirmar(
            `¿Llegó el repuesto del ticket N.º ${n}?`,
            'El ticket vuelve a EN PROCESO con el mismo técnico.',
            () => window.api.retomarTicket(ticket.id),
            `Ticket N.º ${n} en proceso otra vez`
          )
        }
      >
        Llegó el repuesto
      </Button>
    ),
    [ESTADOS.ARCHIVADO]: (
      <>
        <Button
          type="primary"
          onClick={() =>
            confirmar(
              `¿Se devolvió el equipo del ticket N.º ${n}?`,
              'Se quita el aviso. El ticket sigue ARCHIVADO y se puede reabrir si llega el repuesto.',
              () => window.api.equipoDevuelto(ticket.id),
              'Equipo devuelto'
            )
          }
        >
          Equipo devuelto
        </Button>
        <Button
          onClick={() =>
            confirmar(
              `¿Reabrir el ticket N.º ${n}?`,
              'Llegó el repuesto: el ticket vuelve a EN PROCESO con el mismo número. Llame a la persona para que traiga el equipo.',
              () => window.api.reabrirTicket(ticket.id),
              `Ticket N.º ${n} reabierto`
            )
          }
        >
          Reabrir
        </Button>
      </>
    )
  }

  return (
    <>
      {contextoModal}
      {contextoAviso}
      <Drawer
        open
        size="large"
        onClose={alCerrar}
        title={
          <Space>
            <span>Ticket N.º {n}</span>
            <Tag color={colorEstado[ticket.estadoId]}>{ticket.estado}</Tag>
          </Space>
        }
        extra={<Space>{botones[ticket.estadoId]}</Space>}
      >
        <Descriptions size="small" bordered column={1}>
          <Descriptions.Item label="Solicitante">{ticket.solicitante}</Descriptions.Item>
          <Descriptions.Item label="Reparto">{ticket.reparto}</Descriptions.Item>
          <Descriptions.Item label="Teléfono">{ticket.telefono}</Descriptions.Item>
          <Descriptions.Item label="Registrado">{fecha(ticket.creadoEn)}</Descriptions.Item>
          <Descriptions.Item label="Problema">{ticket.descripcion}</Descriptions.Item>
          {ticket.tecnico && (
            <Descriptions.Item label="Técnico">{ticket.tecnico}</Descriptions.Item>
          )}
          {ticket.motivoEspera && ticket.estadoId === ESTADOS.EN_ESPERA && (
            <Descriptions.Item label="En espera por">{ticket.motivoEspera}</Descriptions.Item>
          )}
          {espera && (
            <Descriptions.Item label="Plazo">
              <Tag color={espera.color}>
                Día {espera.dias} de {diasEspera}
              </Tag>
              se archiva solo al cumplir {diasEspera} días
            </Descriptions.Item>
          )}
          {ticket.equipoRecibidoEn && (
            <Descriptions.Item label="Equipo en TICs desde">
              {fecha(ticket.equipoRecibidoEn)}
            </Descriptions.Item>
          )}
          {ticket.archivadoEn && (
            <Descriptions.Item label="Archivado">{fecha(ticket.archivadoEn)}</Descriptions.Item>
          )}
        </Descriptions>

        <Divider titlePlacement="start">Historial</Divider>
        {eventos.length === 0 ? (
          <Empty description="Sin movimientos" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          eventos.map((e, i) => (
            <div key={i} style={{ marginBottom: 12 }}>
              <Typography.Text type="secondary">{fecha(e.fecha)}</Typography.Text>{' '}
              <Tag>{e.estado}</Tag>
              {e.nota}
              {e.tecnico && <Typography.Text type="secondary"> · {e.tecnico}</Typography.Text>}
              {e.pc && <Typography.Text type="secondary"> · {e.pc}</Typography.Text>}
            </div>
          ))
        )}
      </Drawer>

      {/* Tomar: elegir el técnico */}
      <Modal
        open={accion === 'tomar'}
        title={`Tomar el ticket N.º ${n}`}
        okText="Tomar"
        cancelText="Volver"
        okButtonProps={{ disabled: !tecnicoId, loading: enviando }}
        onCancel={() => setAccion(null)}
        onOk={() =>
          ejecutar(
            () => window.api.tomarTicket(ticket.id, tecnicoId as number),
            `Ticket N.º ${n} en proceso`
          )
        }
      >
        <Form layout="vertical">
          <Form.Item label="Técnico que lo atiende" required>
            <Select
              value={tecnicoId}
              onChange={setTecnicoId}
              placeholder="Elija el técnico"
              options={tecnicos.map((t) => ({ value: t.id, label: t.nombres }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Solucionar: categoría (la elige el técnico), falla y solución */}
      <Modal
        open={accion === 'solucionar'}
        title={`Solucionar el ticket N.º ${n}`}
        okText="Solucionar"
        cancelText="Volver"
        okButtonProps={{
          disabled: !tecnicoId || !categoriaId || !falla.trim() || !solucion.trim(),
          loading: enviando
        }}
        onCancel={() => setAccion(null)}
        onOk={() =>
          ejecutar(
            () =>
              window.api.solucionarTicket(ticket.id, {
                tecnicoId: pendiente ? (tecnicoId as number) : null,
                categoriaId: categoriaId as number,
                falla,
                solucion
              }),
            `Ticket N.º ${n} solucionado`
          )
        }
      >
        <Form layout="vertical">
          {pendiente && (
            <Form.Item label="Técnico" required>
              <Select
                value={tecnicoId}
                onChange={setTecnicoId}
                placeholder="Elija el técnico"
                options={tecnicos.map((t) => ({ value: t.id, label: t.nombres }))}
              />
            </Form.Item>
          )}
          <Form.Item label="Categoría" required>
            <Select
              value={categoriaId}
              onChange={setCategoriaId}
              placeholder="¿De qué tipo fue el problema?"
              options={categorias.map((c) => ({ value: c.id, label: c.nombre }))}
            />
          </Form.Item>
          <Form.Item label="Falla encontrada" required>
            <Input.TextArea
              value={falla}
              onChange={(e) => setFalla(e.target.value)}
              autoSize={{ minRows: 2 }}
              placeholder="Ej.: cable de poder dañado"
            />
          </Form.Item>
          <Form.Item label="Solución aplicada" required>
            <Input.TextArea
              value={solucion}
              onChange={(e) => setSolucion(e.target.value)}
              autoSize={{ minRows: 2 }}
              placeholder="Ej.: se cambió el cable de poder"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Poner en espera: motivo y si el equipo se queda en TICs */}
      <Modal
        open={accion === 'espera'}
        title={`Poner en espera el ticket N.º ${n}`}
        okText="Poner en espera"
        cancelText="Volver"
        okButtonProps={{ disabled: !motivo.trim(), loading: enviando }}
        onCancel={() => setAccion(null)}
        onOk={() =>
          ejecutar(
            () => window.api.ponerEnEspera(ticket.id, motivo, equipoEnTics),
            `Ticket N.º ${n} en espera`
          )
        }
      >
        <Form layout="vertical">
          <Form.Item label="¿Qué falta?" required>
            <Input.TextArea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              autoSize={{ minRows: 2 }}
              placeholder="Ej.: falta disco duro de 500 GB"
            />
          </Form.Item>
          <Form.Item>
            <Checkbox checked={equipoEnTics} onChange={(e) => setEquipoEnTics(e.target.checked)}>
              El equipo se queda en TICs
            </Checkbox>
          </Form.Item>
          <Typography.Text type="secondary">
            Si a los {diasEspera} días no llega lo que falta, el ticket se archiva solo
            {equipoEnTics ? ' y aparece en "Equipos por devolver"' : ''}.
          </Typography.Text>
        </Form>
      </Modal>
    </>
  )
}

export default PanelTicket
