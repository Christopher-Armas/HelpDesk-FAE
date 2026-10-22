import { useCallback, useState } from 'react'
import {
  Alert,
  Checkbox,
  Button,
  Card,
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
import { limpiarError, numeroTicket } from '../../utils/formato'

// Altas en dos pasos:
// 1. Solicitante: cédula, datos bloqueados del escalafón y teléfono. "Generar ticket" pregunta si está
//    seguro y reserva el número (migración 003). Desde aquí ya no hay marcha atrás.
// 2. Problema: se ve el número desde el principio, se describe el problema y se registra
//    con una confirmación final. No hay Volver ni Cancelar: el ticket ya está generado.
// La pantalla no se cierra al cambiar de opción del menú (App.tsx): el ticket a medias se conserva.
interface Props {
  // Avisa el número del ticket generado y sin registrar (null cuando no hay ninguno a medias)
  alCambiarEnCurso: (numero: number | null) => void
}

function NuevoTicket({ alCambiarEnCurso }: Props): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [paso, setPaso] = useState(0)
  const [persona, setPersona] = useState<Persona | null>(null)
  const [telefono, setTelefono] = useState('')
  const [numero, setNumero] = useState<number | null>(null)
  const [generando, setGenerando] = useState(false)
  const [descripcion, setDescripcion] = useState('')
  // La persona deja el equipo en TICs: empieza el plazo de 7 días (migración 006)
  const [equipoEnTics, setEquipoEnTics] = useState(false)
  const [error, setError] = useState('')
  const [registrado, setRegistrado] = useState<TicketRegistrado | null>(null)
  // Cambiar la clave vuelve a montar CampoCedula vacío
  const [formulario, setFormulario] = useState(0)

  // useCallback evita que CampoCedula vuelva a buscar en cada render
  const alCambiarPersona = useCallback((p: Persona | null) => {
    setPersona(p)
    setTelefono(p?.telefono ?? '')
    setError('')
  }, [])

  const telefonoCorrecto = telefonoValido(telefono)

  function limpiar(): void {
    alCambiarPersona(null)
    setPaso(0)
    setNumero(null)
    setDescripcion('')
    setEquipoEnTics(false)
    setRegistrado(null)
    setFormulario((n) => n + 1)
    alCambiarEnCurso(null)
  }

  // Paso 1 → 2: primero pregunta, porque al generar ya no hay marcha atrás
  function generar(): void {
    if (!persona) return
    setError('')
    modal.confirm({
      title: 'Generar ticket',
      content: (
        <>
          <p>
            Se asignará el número del ticket para{' '}
            <b>
              {persona.grado} {persona.nombres}
            </b>
            .
          </p>
          <p>
            <b>¿Está seguro de generar el ticket?</b>
          </p>
        </>
      ),
      okText: 'Sí, generar',
      cancelText: 'Revisar los datos',
      onOk: async () => {
        setGenerando(true)
        try {
          const reservado = await window.api.reservarNumeroTicket()
          setNumero(reservado)
          setPaso(1)
          alCambiarEnCurso(reservado)
        } catch (err) {
          setError(`No se pudo generar el número del ticket: ${limpiarError(err)}`)
        } finally {
          setGenerando(false)
        }
      }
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
          <p>
            <b>Equipo en TICs:</b> {equipoEnTics ? 'Sí (empieza el plazo de 7 días)' : 'No'}
          </p>
        </>
      ),
      okText: 'Sí, registrar',
      cancelText: 'Volver',
      onOk: async () => {
        try {
          setRegistrado(
            await window.api.registrarTicket(
              numero,
              persona.cedula,
              telefono,
              descripcion,
              equipoEnTics
            )
          )
          alCambiarEnCurso(null)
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

      {/* Paso 1: aquí todavía se puede cancelar, porque no se ha generado nada */}
      {paso === 0 && (
        <Card
          title="Nuevo ticket"
          style={{ maxWidth: 640, margin: '0 auto' }}
          extra={
            <Space>
              <Button
                type="primary"
                disabled={!persona || !telefonoCorrecto}
                loading={generando}
                onClick={generar}
              >
                Generar ticket
              </Button>
              <Button onClick={limpiar}>Cancelar</Button>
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

            {error && <Alert type="error" showIcon title={error} />}
          </Form>
        </Card>
      )}

      {/* Paso 2: el número del ticket se ve desde el principio. Ya no hay marcha atrás. */}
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
            <Button type="primary" disabled={!descripcion.trim()} onClick={confirmar}>
              Registrar ticket
            </Button>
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

            {/* Si deja el equipo, el plazo empieza aquí: el técnico no tiene que marcar nada */}
            <Form.Item
              extra={
                equipoEnTics
                  ? 'Desde ahora corren 7 días para solucionarlo. Si no, el sistema avisa que hay que devolver el equipo.'
                  : undefined
              }
            >
              <Checkbox checked={equipoEnTics} onChange={(e) => setEquipoEnTics(e.target.checked)}>
                La persona deja el equipo en TICs
              </Checkbox>
            </Form.Item>

            {error && <Alert type="error" showIcon title={error} />}
          </Form>
        </Card>
      )}
    </>
  )
}

export default NuevoTicket
