import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Card, Checkbox, Form, Input, Modal, Result, Select, Space } from 'antd'
import dayjs from 'dayjs'
import CampoCedula from '../../components/CampoCedula'
import { telefonoValido } from '../../../../shared/telefono'
import type { Categoria, Persona, TicketRegistrado } from '../../../../shared/tipos'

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
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [categoriaId, setCategoriaId] = useState<number | undefined>()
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

  // Categorías de la base (Hardware, Software...)
  useEffect(() => {
    window.api
      .listarCategorias()
      .then(setCategorias)
      .catch((err) => setError(`No se pudieron cargar las categorías: ${limpiarError(err)}`))
  }, [])

  const telefonoCorrecto = telefonoValido(telefono)
  const nombreCategoria = categorias.find((c) => c.id === categoriaId)?.nombre ?? ''

  function limpiar(): void {
    alCambiarPersona(null)
    setDescripcion('')
    setCategoriaId(undefined)
    setRegistrado(null)
    setFormulario((n) => n + 1)
  }

  // Segunda confirmación: resumen del ticket antes de guardarlo
  function confirmar(): void {
    if (!persona || !categoriaId) return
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
            <b>Categoría:</b> {nombreCategoria}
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
            await window.api.registrarTicket(persona.cedula, telefono, categoriaId, descripcion)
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

  return (
    <Card title="Nuevo ticket" style={{ maxWidth: 640, margin: '0 auto' }}>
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

            <Form.Item label="Categoría" required>
              <Select
                value={categoriaId}
                onChange={setCategoriaId}
                options={categorias.map((c) => ({ value: c.id, label: c.nombre }))}
                placeholder="Elija el tipo de problema"
              />
            </Form.Item>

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

            <Space>
              <Button
                type="primary"
                disabled={!revisado || !telefonoCorrecto || !categoriaId || !descripcion.trim()}
                onClick={confirmar}
              >
                Registrar ticket
              </Button>
              <Button onClick={limpiar}>Cancelar</Button>
            </Space>
          </>
        )}
      </Form>
    </Card>
  )
}

export default NuevoTicket
