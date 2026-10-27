import { useState } from 'react'
import { Alert, Form, Input, Modal, Typography } from 'antd'
import { limpiarError } from '../utils/formato'

// Mínimo de la base (migraciones 017 y 018)
const MINIMO = 8

interface Props {
  abierta: boolean
  alCerrar: () => void
  // Se llama con el código nuevo cuando la clave se cambió
  alCambiar: (codigo: string) => void
}

// Ventana "Cambiar clave" del administrador que entró
function CambiarClave({ abierta, alCerrar, alCambiar }: Props): React.JSX.Element {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const coinciden = nueva === repetida
  const listo = !!actual && nueva.length >= MINIMO && coinciden

  function cerrar(): void {
    setActual('')
    setNueva('')
    setRepetida('')
    setError('')
    alCerrar()
  }

  async function guardar(): Promise<void> {
    setGuardando(true)
    setError('')
    try {
      const codigo = await window.api.cambiarClave(actual, nueva)
      cerrar()
      alCambiar(codigo)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      open={abierta}
      title="Cambiar clave"
      okText="Guardar"
      cancelText="Volver"
      okButtonProps={{ disabled: !listo, loading: guardando }}
      onCancel={cerrar}
      onOk={guardar}
    >
      <Form layout="vertical">
        <Form.Item label="Clave actual" required>
          <Input.Password value={actual} onChange={(e) => setActual(e.target.value)} />
        </Form.Item>
        <Form.Item
          label="Clave nueva"
          required
          help={nueva && nueva.length < MINIMO ? `Mínimo ${MINIMO} caracteres` : undefined}
          validateStatus={nueva && nueva.length < MINIMO ? 'error' : undefined}
        >
          <Input.Password value={nueva} onChange={(e) => setNueva(e.target.value)} />
        </Form.Item>
        <Form.Item
          label="Repita la clave nueva"
          required
          help={repetida && !coinciden ? 'No coincide con la clave nueva' : undefined}
          validateStatus={repetida && !coinciden ? 'error' : undefined}
        >
          <Input.Password
            value={repetida}
            onChange={(e) => setRepetida(e.target.value)}
            onPressEnter={() => listo && guardar()}
          />
        </Form.Item>
      </Form>
      <Typography.Text type="secondary">
        Al guardar se le mostrará un código de recuperación nuevo.
      </Typography.Text>
      {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
    </Modal>
  )
}

export default CambiarClave
