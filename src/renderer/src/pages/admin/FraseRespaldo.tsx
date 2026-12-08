import { useState } from 'react'
import { Alert, App as AntApp, Button, Card, Checkbox, Form, Input, Modal, Typography } from 'antd'
import { LockOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'
import { problemaFrase } from '../../../../shared/fraseRespaldo'

// Frase de los respaldos (Backup y restauracion, solo el administrador maestro): ponerla o cambiarla
// sin comandos. Se guarda en la PC servidor, se programa el respaldo automatico si falta y se saca un
// respaldo con la nueva. Los respaldos anteriores siguen con la frase anterior.
interface Props {
  enServidor: boolean
  // Si esta PC ya tiene una frase guardada
  tieneFrase: boolean
  revisando: boolean
  alCambiar: () => void
}

function FraseRespaldo({ enServidor, tieneFrase, revisando, alCambiar }: Props): React.JSX.Element {
  const { modal } = AntApp.useApp()
  const [abierta, setAbierta] = useState(false)
  const [frase, setFrase] = useState('')
  const [repetida, setRepetida] = useState('')
  const [clave, setClave] = useState('')
  const [anotada, setAnotada] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const problema = problemaFrase(frase)
  const coinciden = frase === repetida
  const listo = !problema && coinciden && clave !== '' && anotada
  const accion = tieneFrase ? 'Cambiar frase de respaldo' : 'Poner frase de respaldo'

  function cerrar(): void {
    setAbierta(false)
    setFrase('')
    setRepetida('')
    setClave('')
    setAnotada(false)
    setError('')
  }

  async function guardar(): Promise<void> {
    setGuardando(true)
    setError('')
    try {
      const { respaldo, sinProgramar } = await window.api.cambiarFraseRespaldo(clave, frase)
      cerrar()
      alCambiar()
      const contenido = (
        <>
          <p>
            {respaldo ? (
              <>
                Ya se sacó un respaldo con la frase nueva: <b>{respaldo}</b>
              </>
            ) : (
              'La frase quedó guardada, pero no se pudo sacar un respaldo en este momento. Use "Sacar un respaldo y copiarlo a la USB".'
            )}
          </p>
          <p>
            {sinProgramar ??
              'El respaldo automático está programado todos los días. Deje esta PC encendida y con la sesión de Windows iniciada; puede estar bloqueada.'}
          </p>
          {tieneFrase && (
            <p>
              Los respaldos anteriores se abren con la frase anterior. Guarde las dos, con la fecha
              del cambio.
            </p>
          )}
        </>
      )
      if (respaldo && !sinProgramar) {
        modal.success({ title: 'Frase guardada', content: contenido })
      } else {
        modal.warning({ title: 'Frase guardada, pero falta algo', content: contenido })
      }
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Card
      title={
        <TituloWidget
          icono={<LockOutlined />}
          ayuda="Los respaldos se guardan cifrados con esta frase. En esta PC se usa sola; se escribe a mano para recuperar el sistema en otra PC o cuando no se puede ingresar."
        >
          Frase de los respaldos
        </TituloWidget>
      }
    >
      <Typography.Paragraph>
        Anótela en papel y guárdela bajo llave, lejos de la USB. Si se daña esta PC y nadie tiene la
        frase, los respaldos no se pueden abrir.
      </Typography.Paragraph>
      {enServidor ? (
        <Button
          size="large"
          icon={<LockOutlined />}
          disabled={revisando}
          onClick={() => setAbierta(true)}
        >
          {accion}
        </Button>
      ) : (
        <Typography.Text type="secondary">
          Esta opción solo funciona en la PC servidor del HelpDesk.
        </Typography.Text>
      )}

      <Modal
        open={abierta}
        title={accion}
        okText="Guardar"
        cancelText="Volver"
        okButtonProps={{ disabled: !listo, loading: guardando }}
        cancelButtonProps={{ disabled: guardando }}
        closable={!guardando}
        keyboard={!guardando}
        mask={{ closable: false }}
        onOk={guardar}
        onCancel={cerrar}
      >
        {tieneFrase && (
          <Typography.Paragraph type="secondary">
            Los respaldos anteriores seguirán con la frase anterior. No la bote.
          </Typography.Paragraph>
        )}
        <Form layout="vertical">
          <Form.Item
            label="Frase nueva"
            required
            extra="De 12 caracteres o más. Varias palabras que no sean una frase conocida."
            help={frase && problema ? problema : undefined}
            validateStatus={frase && problema ? 'error' : undefined}
          >
            <Input.Password
              value={frase}
              autoComplete="new-password"
              onChange={(e) => setFrase(e.target.value)}
            />
          </Form.Item>
          <Form.Item
            label="Repita la frase nueva"
            required
            help={repetida && !coinciden ? 'No coincide con la frase nueva' : undefined}
            validateStatus={repetida && !coinciden ? 'error' : undefined}
          >
            <Input.Password
              value={repetida}
              autoComplete="new-password"
              onChange={(e) => setRepetida(e.target.value)}
            />
          </Form.Item>
          <Form.Item label="Su clave de administrador maestro" required>
            <Input.Password
              value={clave}
              autoComplete="off"
              onChange={(e) => setClave(e.target.value)}
            />
          </Form.Item>
          <Checkbox checked={anotada} onChange={(e) => setAnotada(e.target.checked)}>
            Ya anoté la frase nueva en papel
          </Checkbox>
        </Form>
        {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
      </Modal>
    </Card>
  )
}

export default FraseRespaldo
