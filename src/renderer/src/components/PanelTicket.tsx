import { useEffect, useState } from 'react'
import {
  Button,
  Card,
  Descriptions,
  Divider,
  Empty,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Tag,
  Typography
} from 'antd'
import type { MessageInstance } from 'antd/es/message/interface'
import { ArrowLeftOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import {
  ESTADOS,
  type Categoria,
  type EventoHistorial,
  type TicketAtencion
} from '../../../shared/tipos'
import {
  colorEstado,
  fechaHora as fecha,
  limpiarError,
  numeroTicket,
  semaforo
} from '../utils/formato'
import SelectorTecnico from './SelectorTecnico'

type Accion = 'tomar' | 'solucionar' | 'espera' | 'devolver' | 'reabrir'

interface Props {
  ticket: TicketAtencion
  diasEspera: number
  // "Volver a la lista"
  alCerrar: () => void
  // Vuelve a cargar la bandeja después de cada acción
  alCambiar: () => Promise<void>
  // Mensajes de éxito o error (vienen de la pantalla, para que se vean aunque se vuelva a la lista)
  aviso: MessageInstance
}

// Orden de trabajo del ticket, con el mismo estilo que Modificación (pantalla de Rosa):
// reemplaza a la lista, con "Volver a la lista", los bloques de la hoja, las acciones y el historial.
function PanelTicket({ ticket, diasEspera, alCerrar, alCambiar, aviso }: Props): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [historial, setHistorial] = useState<{ id: number; eventos: EventoHistorial[] } | null>(
    null
  )
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [accion, setAccion] = useState<Accion | null>(null)
  const [enviando, setEnviando] = useState(false)
  // Datos de los formularios de las acciones
  const [tecnicoId, setTecnicoId] = useState<number | undefined>()
  const [categoriaId, setCategoriaId] = useState<number | undefined>()
  const [falla, setFalla] = useState('')
  const [solucion, setSolucion] = useState('')
  const [motivo, setMotivo] = useState('')
  // Quién se lleva el equipo al solucionar (migración 013)
  const [retiradoPor, setRetiradoPor] = useState('')

  // Lista fija de categorías (los técnicos los carga SelectorTecnico)
  useEffect(() => {
    window.api
      .listarCategorias()
      .then(setCategorias)
      .catch(() => setCategorias([]))
  }, [])

  // Historial del ticket abierto; se vuelve a pedir cada vez que el ticket cambia
  useEffect(() => {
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
    setTecnicoId(ticket.tecnicoId ?? undefined)
    setCategoriaId(undefined)
    setFalla('')
    setSolucion('')
    setMotivo('')
    // Casi siempre se lo lleva el mismo solicitante; si viene otra persona, se cambia
    setRetiradoPor(ticket.solicitante)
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

  const n = numeroTicket(ticket.id)
  const pendiente = ticket.estadoId === ESTADOS.PENDIENTE
  // Plazo del equipo en TICs (migración 005): corre desde que se recibió, en proceso o en espera
  // El equipo se recibe solo en Altas (migraciones 010 y 011): aquí no hay "Recibir equipo"
  const plazo = semaforo(ticket, diasEspera)
  // Con el equipo en TICs, al solucionar se pide quién se lo lleva (migración 013)
  const sinEquipo = !ticket.equipoRecibidoEn
  const sinTecnico = ticket.tecnicoId === null
  const eventos = historial?.id === ticket.id ? historial.eventos : []
  // Fecha de inicio: cuando el técnico lo tomó por primera vez (sale del historial)
  const inicio = eventos.find((e) => e.estado === 'EN PROCESO')?.fecha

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
      <>
        <Button
          type="primary"
          onClick={() =>
            confirmar(
              `¿Llegó el repuesto del ticket N.º ${n}?`,
              'El ticket vuelve a EN PROCESO con el mismo técnico. El plazo sigue contando desde que se recibió el equipo.',
              () => window.api.retomarTicket(ticket.id),
              `Ticket N.º ${n} en proceso otra vez`
            )
          }
        >
          Llegó el repuesto
        </Button>
      </>
    ),
    [ESTADOS.ARCHIVADO]: (
      <>
        <Button type="primary" onClick={() => abrir('devolver')}>
          Equipo devuelto
        </Button>
        <Button onClick={() => abrir('reabrir')}>Reabrir</Button>
      </>
    )
  }

  return (
    <>
      {contextoModal}
      <Card
        title={`Orden de trabajo N.º ${n} - Año ${dayjs(ticket.creadoEn).year()}`}
        extra={
          <Button icon={<ArrowLeftOutlined />} onClick={alCerrar}>
            Volver a la lista
          </Button>
        }
        style={{ maxWidth: 760, margin: '0 auto' }}
      >
        <Descriptions
          title="Identificación del usuario solicitante"
          bordered
          size="small"
          column={{ xs: 1, sm: 2 }}
          extra={<Tag color={colorEstado(ticket.estado)}>{ticket.estado}</Tag>}
        >
          <Descriptions.Item label="Usuario" span={2}>
            {ticket.solicitante}
          </Descriptions.Item>
          <Descriptions.Item label="Cédula" span={2}>
            {ticket.cedula}
          </Descriptions.Item>
          <Descriptions.Item label="Reparto">{ticket.reparto}</Descriptions.Item>
          <Descriptions.Item label="Teléfono">{ticket.telefono}</Descriptions.Item>
          <Descriptions.Item label="Fecha">
            {dayjs(ticket.creadoEn).format('DD/MM/YYYY')}
          </Descriptions.Item>
          <Descriptions.Item label="Hora">
            {dayjs(ticket.creadoEn).format('HH:mm')}
          </Descriptions.Item>
          <Descriptions.Item label="Requerimiento / Reporte de falla" span={2}>
            {ticket.descripcion}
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
            {ticket.tecnico ?? '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Fecha de inicio" span={2}>
            {inicio ? fecha(inicio) : '-'}
          </Descriptions.Item>
          {ticket.motivoEspera && ticket.estadoId === ESTADOS.EN_ESPERA && (
            <Descriptions.Item label="En espera por" span={2}>
              {ticket.motivoEspera}
            </Descriptions.Item>
          )}
          {plazo && (
            <Descriptions.Item label="Plazo del equipo en TICs" span={2}>
              <Tag color={plazo.color}>
                Día {plazo.dias} de {diasEspera}
              </Tag>
              si no se soluciona, se archiva solo y el equipo se devuelve
            </Descriptions.Item>
          )}
          {ticket.equipoRecibidoEn ? (
            <>
              <Descriptions.Item label="Equipo en TICs desde" span={2}>
                {fecha(ticket.equipoRecibidoEn)}
              </Descriptions.Item>
              {ticket.equipoModelo && (
                <Descriptions.Item label="Modelo del equipo" span={2}>
                  {ticket.equipoModelo}
                </Descriptions.Item>
              )}
              {ticket.equipoEntregadoPor && (
                <Descriptions.Item label="Dejó el equipo" span={2}>
                  {ticket.equipoEntregadoPor}
                </Descriptions.Item>
              )}
            </>
          ) : (
            <Descriptions.Item label="Equipo" span={2}>
              No se dejó el equipo en TICs (sin plazo)
            </Descriptions.Item>
          )}
          {ticket.archivadoEn && (
            <Descriptions.Item label="Archivado" span={2}>
              {fecha(ticket.archivadoEn)}
            </Descriptions.Item>
          )}
        </Descriptions>

        <Divider titlePlacement="start">Acciones</Divider>
        <Space wrap>{botones[ticket.estadoId]}</Space>

        <Divider titlePlacement="start">Historial</Divider>
        {eventos.length === 0 ? (
          <Empty description="Sin movimientos" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          eventos.map((e, i) => (
            <div key={i} style={{ marginBottom: 12 }}>
              <Typography.Text type="secondary">{fecha(e.fecha)}</Typography.Text>{' '}
              <Tag color={colorEstado(e.estado)}>{e.estado}</Tag>
              {e.nota}
              {e.tecnico && <Typography.Text type="secondary"> · {e.tecnico}</Typography.Text>}
              {e.pc && <Typography.Text type="secondary"> · {e.pc}</Typography.Text>}
            </div>
          ))
        )}
      </Card>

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
        {/* El equipo ya se marcó en Altas: aquí el técnico solo elige quién lo atiende */}
        <Form layout="vertical">
          <Form.Item label="Técnico que lo atiende" required>
            <SelectorTecnico
              value={tecnicoId}
              onChange={setTecnicoId}
              alError={(m) => aviso.error(limpiarError(m))}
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
          disabled:
            !tecnicoId ||
            !categoriaId ||
            !falla.trim() ||
            !solucion.trim() ||
            (!sinEquipo && !retiradoPor.trim()),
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
                solucion,
                retiradoPor: sinEquipo ? null : retiradoPor
              }),
            sinEquipo
              ? `Ticket N.º ${n} solucionado`
              : `Ticket N.º ${n} solucionado y equipo entregado`
          )
        }
      >
        <Form layout="vertical">
          {pendiente && (
            <Form.Item label="Técnico" required>
              <SelectorTecnico
                value={tecnicoId}
                onChange={setTecnicoId}
                alError={(m) => aviso.error(limpiarError(m))}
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
          {/* Con el equipo en TICs, al solucionar se entrega: se anota quién se lo lleva */}
          {!sinEquipo && (
            <Form.Item
              label="¿Quién se lleva el equipo?"
              required
              extra="Si lo retira otra persona, escriba su grado y nombre."
            >
              <Input value={retiradoPor} onChange={(e) => setRetiradoPor(e.target.value)} />
            </Form.Item>
          )}
        </Form>
      </Modal>

      {/* Poner en espera: qué falta. Sigue en proceso: el plazo no se reinicia ni se detiene */}
      <Modal
        open={accion === 'espera'}
        title={`Poner en espera el ticket N.º ${n}`}
        okText="Poner en espera"
        cancelText="Volver"
        okButtonProps={{ disabled: !motivo.trim(), loading: enviando }}
        onCancel={() => setAccion(null)}
        onOk={() =>
          ejecutar(() => window.api.ponerEnEspera(ticket.id, motivo), `Ticket N.º ${n} en espera`)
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
          <Typography.Text type="secondary">
            {ticket.equipoRecibidoEn
              ? `El ticket sigue en proceso: el plazo de ${diasEspera} días sigue contando desde que se recibió el equipo. Si no se soluciona a tiempo, se archiva solo y aparece en "Equipos por devolver".`
              : 'Sin equipo en TICs no hay plazo.'}
          </Typography.Text>
        </Form>
      </Modal>

      {/* Reabrir: el equipo sigue en TICs y el plazo empieza de nuevo (migración 011).
          Si se archivó sin que nadie lo tomara, hay que elegir el técnico */}
      <Modal
        open={accion === 'reabrir'}
        title={`Reabrir el ticket N.º ${n}`}
        okText="Reabrir"
        cancelText="Volver"
        okButtonProps={{ disabled: sinTecnico && !tecnicoId, loading: enviando }}
        onCancel={() => setAccion(null)}
        onOk={() =>
          ejecutar(
            () => window.api.reabrirTicket(ticket.id, sinTecnico ? (tecnicoId as number) : null),
            `Ticket N.º ${n} reabierto`
          )
        }
      >
        <Form layout="vertical">
          {sinTecnico ? (
            <Form.Item label="Técnico que lo atiende" required>
              <SelectorTecnico
                value={tecnicoId}
                onChange={setTecnicoId}
                alError={(m) => aviso.error(limpiarError(m))}
              />
            </Form.Item>
          ) : (
            <p>
              Lo sigue atendiendo <b>{ticket.tecnico}</b>.
            </p>
          )}
          <Typography.Text type="secondary">
            Llegó el repuesto: el ticket vuelve a EN PROCESO con el mismo número. El equipo sigue en
            TICs, así que el plazo de {diasEspera} días empieza de nuevo desde ahora.
          </Typography.Text>
        </Form>
      </Modal>

      {/* Equipo devuelto: el motivo es obligatorio (migración 008) y queda en el historial */}
      <Modal
        open={accion === 'devolver'}
        title={`Devolver el equipo del ticket N.º ${n}`}
        okText="Equipo devuelto"
        cancelText="Volver"
        okButtonProps={{ disabled: !motivo.trim(), loading: enviando }}
        onCancel={() => setAccion(null)}
        onOk={() => ejecutar(() => window.api.equipoDevuelto(ticket.id, motivo), 'Equipo devuelto')}
      >
        <Form layout="vertical">
          <Form.Item label="¿Por qué se devuelve el equipo?" required>
            <Input.TextArea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              autoSize={{ minRows: 2 }}
              placeholder="Ej.: no tiene solución, la placa madre está dañada"
            />
          </Form.Item>
          <Typography.Text type="secondary">
            Se quita el aviso de la campana. El ticket sigue ARCHIVADO y se puede reabrir si llega
            el repuesto.
          </Typography.Text>
        </Form>
      </Modal>
    </>
  )
}

export default PanelTicket
