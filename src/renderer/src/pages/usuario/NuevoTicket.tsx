import { useCallback, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Descriptions,
  Form,
  Input,
  Modal,
  Result,
  Space,
  Steps,
  Tag
} from 'antd'
import dayjs from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import { telefonoValido } from '../../../../shared/telefono'
import type { Persona, TicketRegistrado } from '../../../../shared/tipos'

// Número del ticket con al menos 3 cifras: 1 → 001
const numeroTicket = (id: number): string => String(id).padStart(3, '0')

// Electron antepone "Error invoking remote method '...': Error:" al mensaje
const limpiarError = (err: unknown): string =>
  (err instanceof Error ? err.message : String(err)).replace(
    /^Error invoking remote method '[^']+': (Error: )?/,
    ''
  )

// Altas en dos pasos:
// 1. Solicitante: cédula, datos bloqueados del escalafón y teléfono → "Generar ticket" reserva el número.
// 2. Problema: se ve el número desde el principio, se describe el problema y se registra
//    con doble confirmación. Si se cancela, el número reservado se salta (migración 003).
function NuevoTicket(): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [paso, setPaso] = useState(0)
  const [persona, setPersona] = useState<Persona | null>(null)
  const [telefono, setTelefono] = useState('')
  const [numero, setNumero] = useState<number | null>(null)
  const [generando, setGenerando] = useState(false)
  const [descripcion, setDescripcion] = useState('')
  const [revisado, setRevisado] = useState(false)
  const [error, setError] = useState('')
  const [registrado, setRegistrado] = useState<TicketRegistrado | null>(null)
  // Cambiar la clave vuelve a montar CampoCedula vacío
  const [formulario, setFormulario] = useState(0)

  // useCallback evita que CampoCedula vuelva a buscar en cada render
  const alCambiarPersona = useCallback((p: Persona | null) => {
    setPersona(p)
    setTelefono(p?.telefono ?? '')
    setRevisado(false)
    setError('')
  }, [])

  const telefonoCorrecto = telefonoValido(telefono)

  function limpiar(): void {
    alCambiarPersona(null)
    setPaso(0)
    setNumero(null)
    setDescripcion('')
    setRegistrado(null)
    setFormulario((n) => n + 1)
  }

  // Paso 1 → 2: reserva el número (si ya tenía uno, por haber vuelto atrás, lo conserva)
  async function generar(): Promise<void> {
    setError('')
    if (numero === null) {
      setGenerando(true)
      try {
        setNumero(await window.api.reservarNumeroTicket())
      } catch (err) {
        setError(`No se pudo generar el número del ticket: ${limpiarError(err)}`)
        return
      } finally {
        setGenerando(false)
      }
    }
    setPaso(1)
  }

  function cancelar(): void {
    if (numero === null) {
      limpiar()
      return
    }
    modal.confirm({
      title: `¿Cancelar el ticket N.º ${numeroTicket(numero)}?`,
      content: 'El número reservado no se usará y quedará como saltado.',
      okText: 'Sí, cancelar',
      cancelText: 'Seguir con el ticket',
      onOk: limpiar
    })
  }

  // Segunda confirmación: resumen del ticket antes de guardarlo
  function confirmar(): void {
    if (!persona || numero === null) return
    modal.confirm({
      title: `¿Registrar el ticket N.º ${numeroTicket(numero)}?`,
      content: (
        <>
          <p>
            <b>Solicitante:</b> {persona.grado} {persona.nombres}
          </p>
          <p>
            <b>Reparto:</b> {persona.reparto}
          </p>
          <p>
            <b>Teléfono:</b> {telefono}
          </p>
          <p>
            <b>Descripción:</b> {descripcion.trim()}
          </p>
        </>
      ),
      okText: 'Sí, registrar',
      cancelText: 'Volver',
      onOk: async () => {
        try {
          setRegistrado(
            await window.api.registrarTicket(numero, persona.cedula, telefono, descripcion)
          )
        } catch (err) {
          setError(`No se pudo registrar el ticket: ${limpiarError(err)}`)
        }
      }
    })
  }

  if (registrado) {
    return (
      <Result
        status="success"
        title={`Ticket N.º ${numeroTicket(registrado.id)} registrado`}
        subTitle={`Fecha y hora: ${dayjs(registrado.creadoEn).format('DD/MM/YYYY HH:mm')} · Estado: PENDIENTE`}
        extra={
          <Button type="primary" onClick={limpiar}>
            Registrar otro ticket
          </Button>
        }
      />
    )
  }

  const pasos = (
    <Steps
      current={paso}
      size="small"
      style={{ marginBottom: 24 }}
      items={[{ title: 'Solicitante' }, { title: 'Problema' }]}
    />
  )

  return (
    <>
      {contextoModal}

      {/* Paso 1: se oculta (no se desmonta) para conservar la cédula si se vuelve atrás */}
      <Card
        title="Nuevo ticket"
        style={{ maxWidth: 640, margin: '0 auto', display: paso === 0 ? undefined : 'none' }}
        extra={
          <Space>
            <Button
              type="primary"
              disabled={!persona || !telefonoCorrecto}
              loading={generando}
              onClick={generar}
            >
              {numero === null ? 'Generar ticket' : `Seguir con el N.º ${numeroTicket(numero)}`}
            </Button>
            <Button onClick={cancelar}>Cancelar</Button>
          </Space>
        }
      >
        {pasos}
        <Form layout="vertical">
          <Form.Item label="Cédula del solicitante" required>
            <CampoCedula key={formulario} onPersona={alCambiarPersona} />
          </Form.Item>
          {/* Datos del escalafón: se llenan solos y no se pueden editar */}
          <Form.Item label="Nombres">
            <Input value={persona?.nombres ?? ''} readOnly disabled={!persona} />
          </Form.Item>
          <Form.Item label="Grado">
            <Input value={persona?.grado ?? ''} readOnly disabled={!persona} />
          </Form.Item>
          <Form.Item label="Reparto">
            <Input value={persona?.reparto ?? ''} readOnly disabled={!persona} />
          </Form.Item>

          {/* Teléfono: bloqueado si el escalafón lo tiene; si no, es obligatorio escribirlo */}
          {persona &&
            (persona.telefono ? (
              <Form.Item label="Teléfono">
                <Input value={persona.telefono} readOnly disabled />
              </Form.Item>
            ) : (
              <Form.Item
                label="Teléfono de contacto"
                required
                validateStatus={telefono && !telefonoCorrecto ? 'error' : undefined}
                help={
                  telefono && !telefonoCorrecto
                    ? 'Celular de 10 dígitos (09…) o fijo de 9 dígitos (02…)'
                    : 'No consta en el escalafón: es obligatorio registrarlo'
                }
              >
                <Input
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
                  maxLength={10}
                  inputMode="numeric"
                  placeholder="Ej.: 0991234567"
                />
              </Form.Item>
            ))}

          {paso === 0 && error && <Alert type="error" showIcon title={error} />}
        </Form>
      </Card>

      {/* Paso 2: el número del ticket se ve desde el principio */}
      {paso === 1 && persona && numero !== null && (
        <Card
          title={
            <Space>
              <span style={{ fontSize: 20 }}>Ticket N.º {numeroTicket(numero)}</span>
              <Tag color="blue">PENDIENTE</Tag>
            </Space>
          }
          style={{ maxWidth: 640, margin: '0 auto' }}
          extra={
            <Space>
              <Button
                type="primary"
                disabled={!revisado || !descripcion.trim()}
                onClick={confirmar}
              >
                Registrar ticket
              </Button>
              <Button onClick={() => setPaso(0)}>Volver</Button>
              <Button onClick={cancelar}>Cancelar</Button>
            </Space>
          }
        >
          {pasos}
          <Descriptions size="small" bordered column={1} style={{ marginBottom: 24 }}>
            <Descriptions.Item label="Solicitante">
              {persona.grado} {persona.nombres}
            </Descriptions.Item>
            <Descriptions.Item label="Reparto">{persona.reparto}</Descriptions.Item>
            <Descriptions.Item label="Teléfono">{telefono}</Descriptions.Item>
          </Descriptions>

          <Form layout="vertical">
            <Form.Item label="Descripción del problema" required>
              <Input.TextArea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                autoSize={{ minRows: 4 }}
                autoFocus
                placeholder="Ej.: la impresora no imprime desde esta mañana"
              />
            </Form.Item>

            {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

            {/* Primera confirmación */}
            <Form.Item style={{ marginBottom: 0 }}>
              <Checkbox checked={revisado} onChange={(e) => setRevisado(e.target.checked)}>
                Revisé que los datos del solicitante y la descripción son correctos
              </Checkbox>
            </Form.Item>
          </Form>
        </Card>
      )}
    </>
  )
}

export default NuevoTicket
