import { useState } from 'react'
import { Alert, Form, Input, Modal, Typography } from 'antd'
import { limpiarError } from '../utils/formato'
import { claveSegura } from '../../../shared/claves'
import ReglasClave from './ReglasClave'

interface Props {
  abierta: boolean
  alCerrar: () => void
  // Se llama cuando la clave se cambió: con el código de recuperación nuevo del administrador, o
  // vacío si es un técnico (no tiene código)
  alCambiar: (codigo: string) => void
  // Obligatoria: el administrador entró con una clave temporal (migración 032) y no puede usar el
  // sistema hasta cambiarla. No se puede cerrar ni volver.
  obligatoria?: boolean
  // Administrador: al guardar se le muestra un código de recuperación
  conCodigo?: boolean
}

// Ventana "Cambiar clave" de quien entró, con las reglas de clave segura (migración 032)
function CambiarClave({
  abierta,
  alCerrar,
  alCambiar,
  obligatoria = false,
  conCodigo = true
}: Props): React.JSX.Element {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const coinciden = nueva === repetida
  const listo = !!actual && claveSegura(nueva) && coinciden && nueva !== actual

  function limpiar(): void {
    setActual('')
    setNueva('')
    setRepetida('')
    setError('')
  }

  function cerrar(): void {
    if (obligatoria) return
    limpiar()
    alCerrar()
  }

  async function guardar(): Promise<void> {
    setGuardando(true)
    setError('')
    try {
      const codigo = await window.api.cambiarClave(actual, nueva)
      limpiar()
      alCerrar()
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
      title={obligatoria ? 'Cambie su clave temporal' : 'Cambiar clave'}
      okText="Guardar"
      cancelText="Volver"
      okButtonProps={{ disabled: !listo, loading: guardando }}
      cancelButtonProps={{ style: obligatoria ? { display: 'none' } : undefined }}
      closable={!obligatoria}
      mask={{ closable: !obligatoria }}
      keyboard={!obligatoria}
      onCancel={cerrar}
      onOk={guardar}
    >
      {obligatoria && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          title="Entró con una clave temporal. Antes de usar el sistema tiene que poner una clave propia."
        />
      )}
      <Form layout="vertical">
        <Form.Item label={obligatoria ? 'Clave temporal' : 'Clave actual'} required>
          <Input.Password value={actual} onChange={(e) => setActual(e.target.value)} />
        </Form.Item>
        <Form.Item label="Clave nueva" required style={{ marginBottom: 0 }}>
          <Input.Password value={nueva} onChange={(e) => setNueva(e.target.value)} />
        </Form.Item>
        <ReglasClave clave={nueva} />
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
      {conCodigo && (
        <Typography.Text type="secondary">
          Al guardar se le mostrará un código de recuperación nuevo.
        </Typography.Text>
      )}
      {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
    </Modal>
  )
}

export default CambiarClave
