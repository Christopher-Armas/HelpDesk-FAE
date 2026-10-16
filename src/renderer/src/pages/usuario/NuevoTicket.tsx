import { useCallback, useState } from 'react'
import { Alert, Button, Card, Checkbox, Form, Input, Modal, Result, Space } from 'antd'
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

// Altas: cédula, datos bloqueados del escalafón, teléfono, descripción y doble confirmación
function NuevoTicket(): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [persona, setPersona] = useState<Persona | null>(null)
  const [telefono, setTelefono] = useState('')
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
    setDescripcion('')
    setRegistrado(null)
    setFormulario((n) => n + 1)
  }

  // Segunda confirmación: resumen del ticket antes de guardarlo
  function confirmar(): void {
    if (!persona) return
    modal.confirm({
      title: '¿Registrar este ticket?',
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
          setRegistrado(await window.api.registrarTicket(persona.cedula, telefono, descripcion))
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

  return (
    <Card
      title="Nuevo ticket"
      style={{ maxWidth: 640, margin: '0 auto' }}
      // Botones arriba, siempre visibles sin bajar por el formulario
      extra={
        <Space>
          <Button
            type="primary"
            disabled={!persona || !revisado || !telefonoCorrecto || !descripcion.trim()}
            onClick={confirmar}
          >
            Registrar ticket
          </Button>
          <Button onClick={limpiar}>Cancelar</Button>
        </Space>
      }
    >
      {contextoModal}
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

        {persona && (
          <>
            {/* Teléfono: bloqueado si el escalafón lo tiene; si no, es obligatorio escribirlo */}
            {persona.telefono ? (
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
            )}

            <Form.Item label="Descripción del problema" required>
              <Input.TextArea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                autoSize={{ minRows: 4 }}
                placeholder="Ej.: la impresora no imprime desde esta mañana"
              />
            </Form.Item>

            {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

            {/* Primera confirmación */}
            <Form.Item>
              <Checkbox checked={revisado} onChange={(e) => setRevisado(e.target.checked)}>
                Revisé que los datos del solicitante y la descripción son correctos
              </Checkbox>
            </Form.Item>
          </>
        )}
      </Form>
    </Card>
  )
}

export default NuevoTicket
