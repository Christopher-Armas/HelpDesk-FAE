import { useEffect, useState } from 'react'
import { Alert, App, Button, Form, Input, Segmented, Select, Typography } from 'antd'
import type { Sesion, Tecnico } from '../../../shared/tipos'
import { limpiarError } from '../utils/formato'
import { mostrarCodigo } from '../utils/codigoRecuperacion'
import { LockOutlined, UserOutlined } from '@ant-design/icons'

interface Props {
  alEntrar: (sesion: Sesion) => void
}

// Marco del ingreso, a pantalla completa (estilos .login-* en main.css):
// - a la izquierda, una escena de cielo nocturno en azul con el título abajo;
// - a la derecha, un panel blanco con el formulario.
function MarcoIngreso({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="login-fondo">
      <div className="login-escena">
        <span className="login-astro grande" />
        <span className="login-astro mediano" />
        <span className="login-astro chico" />
        <span className="login-estela uno" />
        <span className="login-estela dos" />
        <div className="login-titulo">
          MESA DE AYUDA
          <br />
          <span className="login-titulo-color">FAE</span>
        </div>
      </div>
      <div className="login-lado">
        <div className="login-formulario">{children}</div>
      </div>
    </div>
  )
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

  // "¿Olvidó su clave?": se pone una clave nueva con el código de recuperación
  if (recuperando) {
    return (
      <MarcoIngreso>
        <div className="login-encabezado">Recuperar clave del administrador</div>
        <Form layout="vertical">
          <Form.Item label="Usuario" required>
            <Input variant="filled" value={usuario} onChange={(e) => setUsuario(e.target.value)} />
          </Form.Item>
          <Form.Item label="Código de recuperación" required>
            <Input
              variant="filled"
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
            <Input.Password
              variant="filled"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
            />
          </Form.Item>
          <Form.Item
            label="Repita la clave nueva"
            required
            help={repetida && repetida !== nueva ? 'No coincide con la clave nueva' : undefined}
            validateStatus={repetida && repetida !== nueva ? 'error' : undefined}
          >
            <Input.Password
              variant="filled"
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
        <Button
          type="primary"
          size="large"
          block
          className="login-boton"
          disabled={!recuperacionLista}
          loading={entrando}
          onClick={recuperar}
          style={{ marginTop: 20 }}
        >
          Cambiar clave
        </Button>
        <Button
          type="link"
          block
          onClick={() => {
            setRecuperando(false)
            setError('')
          }}
        >
          Volver al ingreso
        </Button>
      </MarcoIngreso>
    )
  }

  return (
    <MarcoIngreso>
      <div className="login-grande">INGRESO</div>
      <div className="login-indicacion">Elija cómo ingresa a la mesa de ayuda</div>
      <Segmented
        block
        size="large"
        value={pestana}
        onChange={(valor) => {
          setPestana(valor)
          setError('')
        }}
        options={[
          { value: 'tecnico', label: 'Técnico' },
          { value: 'admin', label: 'Administrador' }
        ]}
        style={{ marginBottom: 24 }}
      />

      {pestana === 'tecnico' ? (
        <Form layout="vertical" size="large">
          <Form.Item label="Técnico">
            <Select
              showSearch
              variant="filled"
              value={tecnicoId}
              onChange={setTecnicoId}
              optionFilterProp="label"
              placeholder="Elija su nombre"
              options={tecnicos.map((t) => ({ value: t.id, label: t.nombres }))}
              autoFocus
            />
          </Form.Item>
        </Form>
      ) : (
        <Form layout="vertical" size="large">
          <Form.Item label="Usuario">
            <Input
              variant="filled"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder="Su usuario"
              prefix={<UserOutlined />}
              autoComplete="off"
              onPressEnter={entrar}
            />
          </Form.Item>
          <Form.Item label="Clave" style={{ marginBottom: 4 }}>
            <Input.Password
              variant="filled"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="Su clave"
              prefix={<LockOutlined />}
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
      )}

      {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}

      <Button
        type="primary"
        size="large"
        block
        className="login-boton"
        disabled={!listo}
        loading={entrando}
        onClick={entrar}
        style={{ marginTop: 20 }}
      >
        Ingresar
      </Button>

      <div className="login-separador" />
      <div className="login-pie">
        {pestana === 'tecnico' && <span>Por ahora los técnicos entran sin clave. </span>}
        <Button type="link" size="small" style={{ padding: 0 }} onClick={() => window.close()}>
          Salir
        </Button>
      </div>
    </MarcoIngreso>
  )
}

export default Login
