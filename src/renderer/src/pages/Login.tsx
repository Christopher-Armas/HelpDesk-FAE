import { useEffect, useState } from 'react'
import { Alert, App, Button, Card, Form, Input, Select, Space, Tabs, Typography } from 'antd'
import type { Sesion, Tecnico } from '../../../shared/tipos'
import { limpiarError } from '../utils/formato'
import { mostrarCodigo } from '../utils/codigoRecuperacion'

interface Props {
  alEntrar: (sesion: Sesion) => void
}

// Ingreso a la app, como el del sistema del ingeniero (pestañas Usuario y Mantenimiento):
// - Técnico: elige su nombre, sin clave por ahora. Ve "Ingreso de tickets".
// - Administrador: usuario y clave (cifrada en la base, migración 017). Ve todo.
//   "¿Olvidó su clave?": usuario + código de recuperación + clave nueva (migración 018).
function Login({ alEntrar }: Props): React.JSX.Element {
  const { modal } = App.useApp()
  const [pestana, setPestana] = useState('tecnico')
  // Formulario "¿Olvidó su clave?"
  const [recuperando, setRecuperando] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  const [tecnicoId, setTecnicoId] = useState<number | undefined>()
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [entrando, setEntrando] = useState(false)

  useEffect(() => {
    window.api
      .listarTecnicos()
      .then(setTecnicos)
      .catch((err) => setError(`No se pudo cargar la lista de técnicos: ${limpiarError(err)}`))
  }, [])

  const listo = pestana === 'tecnico' ? !!tecnicoId : !!usuario.trim() && !!clave

  async function entrar(): Promise<void> {
    if (!listo) return
    setEntrando(true)
    setError('')
    try {
      alEntrar(
        pestana === 'tecnico'
          ? await window.api.entrarTecnico(tecnicoId as number)
          : await window.api.entrarAdministrador(usuario, clave)
      )
    } catch (err) {
      setError(limpiarError(err))
      setClave('')
    } finally {
      setEntrando(false)
    }
  }

  const recuperacionLista =
    !!usuario.trim() && !!codigo.trim() && nueva.length >= 8 && nueva === repetida

  async function recuperar(): Promise<void> {
    if (!recuperacionLista) return
    setEntrando(true)
    setError('')
    try {
      const codigoNuevo = await window.api.recuperarClave(usuario, codigo, nueva)
      setRecuperando(false)
      setCodigo('')
      setNueva('')
      setRepetida('')
      setClave('')
      mostrarCodigo(modal, codigoNuevo)
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setEntrando(false)
    }
  }

  const fondo: React.CSSProperties = {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f5f5f5'
  }

  // "¿Olvidó su clave?": se pone una clave nueva con el código de recuperación
  if (recuperando) {
    return (
      <div style={fondo}>
        <Card title="Recuperar clave del administrador" style={{ width: 440 }}>
          <Form layout="vertical">
            <Form.Item label="Usuario" required>
              <Input value={usuario} onChange={(e) => setUsuario(e.target.value)} />
            </Form.Item>
            <Form.Item label="Código de recuperación" required>
              <Input
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                placeholder="Ej.: K7M2-PQ9X-4TRB"
                autoComplete="off"
              />
            </Form.Item>
            <Form.Item
              label="Clave nueva"
              required
              help={nueva && nueva.length < 8 ? 'Mínimo 8 caracteres' : undefined}
              validateStatus={nueva && nueva.length < 8 ? 'error' : undefined}
            >
              <Input.Password value={nueva} onChange={(e) => setNueva(e.target.value)} />
            </Form.Item>
            <Form.Item
              label="Repita la clave nueva"
              required
              help={repetida && repetida !== nueva ? 'No coincide con la clave nueva' : undefined}
              validateStatus={repetida && repetida !== nueva ? 'error' : undefined}
            >
              <Input.Password
                value={repetida}
                onChange={(e) => setRepetida(e.target.value)}
                onPressEnter={recuperar}
              />
            </Form.Item>
          </Form>
          <Typography.Text type="secondary">
            El código es el que se mostró al cambiar la clave. Sirve una sola vez: se le dará uno
            nuevo.
          </Typography.Text>
          {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
          <Space style={{ marginTop: 24, width: '100%', justifyContent: 'center' }}>
            <Button
              type="primary"
              disabled={!recuperacionLista}
              loading={entrando}
              onClick={recuperar}
            >
              Cambiar clave
            </Button>
            <Button
              onClick={() => {
                setRecuperando(false)
                setError('')
              }}
            >
              Volver
            </Button>
          </Space>
        </Card>
      </div>
    )
  }

  return (
    <div style={fondo}>
      <Card title="Ingreso - HelpDesk TI" style={{ width: 440 }}>
        <Tabs
          activeKey={pestana}
          onChange={(clave) => {
            setPestana(clave)
            setError('')
          }}
          items={[
            {
              key: 'tecnico',
              label: 'Técnico',
              children: (
                <Form layout="vertical">
                  <Form.Item label="Técnico">
                    <Select
                      showSearch
                      value={tecnicoId}
                      onChange={setTecnicoId}
                      optionFilterProp="label"
                      placeholder="Elija su nombre"
                      options={tecnicos.map((t) => ({ value: t.id, label: t.nombres }))}
                      autoFocus
                    />
                  </Form.Item>
                  <Typography.Text type="secondary">
                    Por ahora los técnicos entran sin clave.
                  </Typography.Text>
                </Form>
              )
            },
            {
              key: 'admin',
              label: 'Administrador',
              children: (
                <Form layout="vertical">
                  <Form.Item label="Usuario">
                    <Input
                      value={usuario}
                      onChange={(e) => setUsuario(e.target.value)}
                      autoComplete="off"
                      onPressEnter={entrar}
                    />
                  </Form.Item>
                  <Form.Item label="Clave">
                    <Input.Password
                      value={clave}
                      onChange={(e) => setClave(e.target.value)}
                      onPressEnter={entrar}
                    />
                  </Form.Item>
                  <Button
                    type="link"
                    style={{ padding: 0 }}
                    onClick={() => {
                      setRecuperando(true)
                      setError('')
                    }}
                  >
                    ¿Olvidó su clave?
                  </Button>
                </Form>
              )
            }
          ]}
        />

        {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}

        <Space style={{ marginTop: 24, width: '100%', justifyContent: 'center' }}>
          <Button type="primary" disabled={!listo} loading={entrando} onClick={entrar}>
            Ingresar
          </Button>
          <Button onClick={() => window.close()}>Salir</Button>
        </Space>
      </Card>
    </div>
  )
}

export default Login
