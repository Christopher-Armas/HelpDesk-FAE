import { useState } from 'react'
import { Alert, Button, Checkbox, Form, Input, Modal, Result, Space, Typography } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import type { Persona, TicketRegistrado } from '../../../../preload/index.d'
import { validarCedula } from '../../utils/cedula'

// Celular 09 + 8 dígitos, o fijo 0X + 7 dígitos (igual que en la base)
const TELEFONO_VALIDO = /^(09\d{8}|0[2-7]\d{7})$/

// Número del ticket con al menos 3 cifras: 1 → 001
const numeroTicket = (id: number): string => String(id).padStart(3, '0')

// Quita el prefijo que agrega Electron a los errores que vienen por IPC
const mensajeError = (error: unknown): string =>
  String(error instanceof Error ? error.message : error).replace(
    /^Error invoking remote method '[^']+': (Error: )?/,
    ''
  )

// Semana 2: cédula, datos bloqueados del personal, teléfono, descripción y doble confirmación
function NuevoTicket(): React.JSX.Element {
  const [modal, contextoModal] = Modal.useModal()
  const [cedula, setCedula] = useState('')
  const [persona, setPersona] = useState<Persona | null>(null)
  const [telefono, setTelefono] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [revisado, setRevisado] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const [error, setError] = useState('')
  const [registrado, setRegistrado] = useState<TicketRegistrado | null>(null)

  const telefonoValido = TELEFONO_VALIDO.test(telefono)

  const limpiar = (): void => {
    setCedula('')
    setPersona(null)
    setTelefono('')
    setDescripcion('')
    setRevisado(false)
    setError('')
    setRegistrado(null)
  }

  // Al cambiar la cédula se descartan los datos de la búsqueda anterior
  const cambiarCedula = (valor: string): void => {
    setCedula(valor.replace(/\D/g, ''))
    setPersona(null)
    setTelefono('')
    setRevisado(false)
    setError('')
  }

  const buscar = async (): Promise<void> => {
    if (!validarCedula(cedula)) {
      setError('La cédula no es válida. Revise los 10 dígitos.')
      return
    }
    setBuscando(true)
    try {
      const encontrada = await window.api.buscarPersona(cedula)
      if (encontrada) {
        setPersona(encontrada)
        setTelefono(encontrada.telefono ?? '')
      } else setError('La cédula no consta en el escalafón del personal.')
    } catch (e) {
      setError(`No se pudo consultar la base de datos: ${mensajeError(e)}`)
    } finally {
      setBuscando(false)
    }
  }

  // Segunda confirmación: resumen del ticket antes de guardarlo
  const confirmar = (): void => {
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
        } catch (e) {
          setError(`No se pudo registrar el ticket: ${mensajeError(e)}`)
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
    <>
      {contextoModal}
      <Typography.Title level={3}>Registro de ticket</Typography.Title>

      <Form layout="vertical" style={{ maxWidth: 640 }}>
        <Form.Item label="Cédula del solicitante" required>
          <Space.Compact style={{ width: '100%' }}>
            <Input
              value={cedula}
              onChange={(e) => cambiarCedula(e.target.value)}
              onPressEnter={buscar}
              maxLength={10}
              placeholder="10 dígitos"
              autoFocus
            />
            <Button
              type="primary"
              icon={<SearchOutlined />}
              loading={buscando}
              disabled={cedula.length !== 10}
              onClick={buscar}
            >
              Buscar
            </Button>
          </Space.Compact>
        </Form.Item>

        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}

        {persona && (
          <>
            {/* Datos del escalafón: solo lectura */}
            <Form.Item label="Grado">
              <Input value={persona.grado} disabled />
            </Form.Item>
            <Form.Item label="Nombres">
              <Input value={persona.nombres} disabled />
            </Form.Item>
            <Form.Item label="Reparto">
              <Input value={persona.reparto} disabled />
            </Form.Item>

            {/* Teléfono: bloqueado si el escalafón lo tiene; si no, es obligatorio escribirlo */}
            {persona.telefono ? (
              <Form.Item label="Teléfono">
                <Input value={persona.telefono} disabled />
              </Form.Item>
            ) : (
              <Form.Item
                label="Teléfono de contacto"
                required
                validateStatus={telefono && !telefonoValido ? 'error' : undefined}
                help={
                  telefono && !telefonoValido
                    ? 'Celular de 10 dígitos (09…) o fijo de 9 dígitos (02…)'
                    : 'No consta en el escalafón: es obligatorio registrarlo'
                }
              >
                <Input
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
                  maxLength={10}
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

            {/* Primera confirmación */}
            <Form.Item>
              <Checkbox checked={revisado} onChange={(e) => setRevisado(e.target.checked)}>
                Revisé que los datos del solicitante y la descripción son correctos
              </Checkbox>
            </Form.Item>

            <Space>
              <Button
                type="primary"
                disabled={!revisado || !telefonoValido || !descripcion.trim()}
                onClick={confirmar}
              >
                Registrar ticket
              </Button>
              <Button onClick={limpiar}>Cancelar</Button>
            </Space>
          </>
        )}
      </Form>
    </>
  )
}

export default NuevoTicket
