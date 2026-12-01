import EtiquetaConAyuda from './EtiquetaConAyuda'
import { useState } from 'react'
import { Alert, Form, Input, Modal } from 'antd'
import { limpiarError } from '../utils/formato'
import { claveSegura } from '../../../shared/claves'
import ReglasClave from './ReglasClave'

interface Props {
  abierta: boolean
  alCerrar: () => void
  // Se llama cuando la clave se cambio: con el codigo de recuperacion nuevo del administrador, o
  // vacio si es un tecnico (no tiene codigo)
  alCambiar: (codigo: string) => void
  // Clave temporal: el administrador entro con una clave temporal (migracion 032). Desde el
  // 2026-11-10 se puede omitir con "Omitir por ahora"; la ventana vuelve a
  // salir en cada ingreso hasta que se cambie.
  obligatoria?: boolean
  // Administrador: al guardar se le muestra un codigo de recuperacion
  conCodigo?: boolean
  // Portal de solicitantes (2026-11-30): con la clave temporal no se puede generar ordenes (lo
  // revisa el servidor), asi que no hay "Omitir": el boton es "Cerrar sesion"
  alSalir?: () => void
}

// Ventana "Cambiar clave" de quien entro, con las reglas de clave segura (migracion 032)
function CambiarClave({
  abierta,
  alCerrar,
  alCambiar,
  obligatoria = false,
  conCodigo = true,
  alSalir
}: Props): React.JSX.Element {
  const sinOmitir = obligatoria && alSalir !== undefined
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
      title={
        <EtiquetaConAyuda
          ayuda={
            conCodigo
              ? 'Al guardar se le mostrará un código de recuperación nuevo. Guárdelo para recuperar el acceso si olvida la clave.'
              : undefined
          }
        >
          {obligatoria ? 'Cambie su clave temporal' : 'Cambiar clave'}
        </EtiquetaConAyuda>
      }
      okText="Guardar"
      cancelText={sinOmitir ? 'Cerrar sesión' : obligatoria ? 'Omitir por ahora' : 'Volver'}
      okButtonProps={{ disabled: !listo, loading: guardando }}
      // Con la clave temporal no se cierra por accidente (clic afuera o Esc): solo con el boton
      closable={!obligatoria}
      mask={{ closable: !obligatoria }}
      keyboard={!obligatoria}
      onCancel={sinOmitir ? alSalir : cerrar}
      onOk={guardar}
    >
      {obligatoria && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          title={
            sinOmitir
              ? 'Entró con una clave temporal. Para generar órdenes de trabajo ponga ahora una clave propia.'
              : 'Entró con una clave temporal. Se recomienda poner una clave propia ahora; si la omite, este aviso saldrá cada vez que ingrese.'
          }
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

      {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
    </Modal>
  )
}

export default CambiarClave
