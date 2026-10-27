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
  Space,
  Tag,
  Typography
} from 'antd'
import { ArrowLeftOutlined, SearchOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { ESTADOS, type EventoHistorial, type TicketConsulta } from '../../../../shared/tipos'
import { colorEstado, fechaHora, limpiarError, numeroTicket } from '../../utils/formato'
import SelectorTecnico from '../../components/SelectorTecnico'
import { useSesion } from '../../utils/sesion'

// Diseño de Rosa (orden de la hoja "Orden de trabajo" de TIC DIRACE), conectado a la base (014):
// - Se va directo a la orden con su número (buscar por cédula es de Consulta).
// - Se corrige solo el "Trabajo realizado" (la solución) de los tickets SOLUCIONADOS.
// - Se reactivan los ARCHIVADOS y los SOLUCIONADOS, con el mismo número y un motivo.

// Lo que aún no tiene dato se muestra con un guion
const oGuion = (texto: string | null): string => texto || '-'

function Modificacion(): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [aviso, contextoAviso] = message.useMessage()
  const sesion = useSesion()
  const [numero, setNumero] = useState('')
  // Número buscado que no existe ('' = sin aviso)
  const [noEncontrado, setNoEncontrado] = useState('')
  const [error, setError] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [orden, setOrden] = useState<TicketConsulta | null>(null)
  const [eventos, setEventos] = useState<EventoHistorial[]>([])
  const [trabajo, setTrabajo] = useState('')
  const [guardando, setGuardando] = useState(false)
  // Ventana Reactivar
  const [reactivando, setReactivando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [tecnicoId, setTecnicoId] = useState<number | undefined>()
  const [entregadoPor, setEntregadoPor] = useState('')
  const [modelo, setModelo] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Trae la orden de la base (y su historial, solo para las fechas de inicio y culminación)
  const cargar = useCallback(async (id: number): Promise<TicketConsulta | null> => {
    const encontrada = await window.api.obtenerOrden(id)
    setOrden(encontrada)
    setTrabajo(encontrada?.solucion ?? '')
    setEventos(encontrada ? await window.api.historialTicket(id) : [])
    return encontrada
  }, [])

  async function buscar(): Promise<void> {
    if (!numero) return
    setBuscando(true)
    setError('')
    try {
      const encontrada = await cargar(Number(numero))
      // Se muestra con 3 cifras: "7" es la orden 007
      setNoEncontrado(encontrada ? '' : numero.padStart(3, '0'))
    } catch (err) {
      setError(`No se pudo buscar la orden: ${limpiarError(err)}`)
    } finally {
      setBuscando(false)
    }
  }

  function volver(): void {
    setOrden(null)
    setNumero('')
    setError('')
  }

  // Si otra PC cambia la orden abierta, se vuelve a traer
  useEffect(() => {
    if (!orden) return
    const id = orden.id
    return window.api.alCambiarTickets(() => {
      cargar(id).catch(() => {})
    })
  }, [orden, cargar])

  // Paso 1: escribir el número de la orden que se quiere modificar
  if (!orden) {
    return (
      <Card title="Modificación de órdenes de trabajo">
        <Space.Compact>
          <Input
            value={numero}
            onChange={(e) => {
              setNumero(e.target.value.replace(/\D/g, ''))
              setNoEncontrado('')
            }}
            onPressEnter={buscar}
            placeholder="N.º de orden de trabajo"
            inputMode="numeric"
            autoFocus
            style={{ width: 220 }}
          />
          <Button type="primary" icon={<SearchOutlined />} loading={buscando} onClick={buscar}>
            Buscar
          </Button>
        </Space.Compact>

        {noEncontrado && (
          <Alert
            type="warning"
            showIcon
            style={{ marginTop: 16, maxWidth: 460 }}
            title={`No existe la orden de trabajo N.º ${noEncontrado}.`}
          />
        )}
        {error && <Alert type="error" showIcon style={{ marginTop: 16 }} title={error} />}
      </Card>
    )
  }

  // Paso 2: la orden de trabajo buscada
  const n = numeroTicket(orden.id)
  const solucionado = orden.estadoId === ESTADOS.SOLUCIONADO
  const sePuedeReactivar = solucionado || orden.estadoId === ESTADOS.ARCHIVADO
  // El equipo ya salió de TICs (devuelto o entregado): para reactivar, la persona lo trae de nuevo
  const equipoAfuera = !!orden.equipoRecibidoEn && !!orden.equipoDevueltoEn
  const sinTecnico = orden.tecnicoId === null
  const trabajoCambio = trabajo.trim() !== (orden.solucion ?? '').trim()
  // Inicio: la primera vez que el técnico lo tomó; culminación: la última vez que se solucionó
  const inicio = eventos.find((e) => e.estado === 'EN PROCESO')?.fecha
  const culminacion = solucionado
    ? [...eventos].reverse().find((e) => e.estado === 'SOLUCIONADO')?.fecha
    : undefined

  function guardarTrabajo(): void {
    if (!orden) return
    const id = orden.id
    modal.confirm({
      title: `¿Corregir el trabajo realizado de la orden N.º ${n}?`,
      width: 560,
      content: (
        <>
          <p>
            <b>Antes:</b> {orden.solucion}
          </p>
          <p>
            <b>Después:</b> {trabajo.trim()}
          </p>
          <Typography.Text type="secondary">
            La corrección queda en el historial con el texto anterior y el nuevo.
          </Typography.Text>
        </>
      ),
      okText: 'Sí, guardar',
      cancelText: 'Revisar',
      onOk: async () => {
        setGuardando(true)
        try {
          await window.api.corregirTrabajo(id, trabajo)
          aviso.success('Trabajo realizado corregido')
        } catch (err) {
          aviso.error(limpiarError(err))
        } finally {
          setGuardando(false)
          await cargar(id).catch(() => {})
        }
      }
    })
  }

  function abrirReactivar(): void {
    if (!orden) return
    setMotivo('')
    // Si el ticket no tiene técnico, se propone el que entró a la app (se puede cambiar)
    setTecnicoId(sesion?.rol === 'tecnico' ? sesion.id : undefined)
    // Casi siempre lo trae el mismo solicitante y es el mismo equipo
    setEntregadoPor(orden.solicitante)
    setModelo(orden.equipoModelo ?? '')
    setReactivando(true)
  }

  async function reactivar(): Promise<void> {
    if (!orden) return
    const id = orden.id
    setEnviando(true)
    try {
      await window.api.reactivarTicket(id, {
        motivo,
        tecnicoId: sinTecnico ? (tecnicoId ?? null) : null,
        entregadoPor: equipoAfuera ? entregadoPor : null,
        modelo: equipoAfuera ? modelo : null
      })
      aviso.success(`Orden N.º ${n} reactivada: ahora está EN PROCESO en Atención`)
      setReactivando(false)
    } catch (err) {
      aviso.error(limpiarError(err))
    } finally {
      setEnviando(false)
      await cargar(id).catch(() => {})
    }
  }

  return (
    <>
      {contextoModal}
      {contextoAviso}
      <Card
        title={`Orden de trabajo N.º ${n} - Año ${dayjs(orden.creadoEn).year()}`}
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
          extra={<Tag color={colorEstado(orden.estado)}>{orden.estado}</Tag>}
        >
          <Descriptions.Item label="Usuario" span={2}>
            {orden.solicitante}
          </Descriptions.Item>
          <Descriptions.Item label="Cédula" span={2}>
            {orden.cedula}
          </Descriptions.Item>
          <Descriptions.Item label="Dirección / Dpto.">{orden.reparto}</Descriptions.Item>
          <Descriptions.Item label="Teléfono">{orden.telefono}</Descriptions.Item>
          <Descriptions.Item label="Fecha">
            {dayjs(orden.creadoEn).format('DD/MM/YYYY')}
          </Descriptions.Item>
          <Descriptions.Item label="Hora">
            {dayjs(orden.creadoEn).format('HH:mm')}
          </Descriptions.Item>
          <Descriptions.Item label="Requerimiento / Reporte de falla" span={2}>
            {orden.descripcion}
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
            {oGuion(orden.tecnico)}
          </Descriptions.Item>
          <Descriptions.Item label="Fecha de inicio">
            {inicio ? fechaHora(inicio) : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Fecha de culminación">
            {culminacion ? fechaHora(culminacion) : '-'}
          </Descriptions.Item>
        </Descriptions>

        {/* Trabajo realizado: se corrige solo en los solucionados */}
        {solucionado ? (
          <>
            <Form layout="vertical" style={{ marginTop: 24 }}>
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
                disabled={!trabajoCambio || !trabajo.trim()}
                loading={guardando}
                onClick={guardarTrabajo}
              >
                Guardar cambios
              </Button>
              <Button disabled={!trabajoCambio} onClick={() => setTrabajo(orden.solucion ?? '')}>
                Cancelar
              </Button>
            </Space>
          </>
        ) : (
          <Alert
            type="info"
            showIcon
            style={{ marginTop: 24 }}
            title="El trabajo realizado se escribe al solucionar el ticket en Atención de incidencias. Aquí solo se corrige el de los tickets solucionados."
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
            (equipoAfuera && (!entregadoPor.trim() || !modelo.trim())),
          loading: enviando
        }}
        onCancel={() => setReactivando(false)}
        onOk={reactivar}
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
                extra="El equipo ya se había entregado. Si lo trae otra persona, escriba su grado y nombre."
              >
                <Input
                  value={entregadoPor}
                  onChange={(e) => setEntregadoPor(e.target.value)}
                  maxLength={150}
                />
              </Form.Item>
              <Form.Item label="Modelo del equipo" required>
                <Input value={modelo} onChange={(e) => setModelo(e.target.value)} maxLength={120} />
              </Form.Item>
            </>
          )}
          <Typography.Text type="secondary">
            {orden.equipoRecibidoEn
              ? 'El equipo queda en TICs y el plazo de 7 días empieza de nuevo desde ahora.'
              : 'No se dejó equipo en TICs: el ticket no tiene plazo.'}
          </Typography.Text>
        </Form>
      </Modal>
    </>
  )
}

export default Modificacion
