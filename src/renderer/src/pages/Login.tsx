import { useEffect, useState } from 'react'
import RestaurarDesdeInicio from '../components/RestaurarDesdeInicio'
import { Alert, App, Button, Form, Input, Segmented, Select, Typography } from 'antd'
import type { ItemEscalafon, Sesion, Tecnico } from '../../../shared/tipos'
import { limpiarError } from '../utils/formato'
import { mostrarCodigo } from '../utils/codigoRecuperacion'
import { claveSegura } from '../../../shared/claves'
import ReglasClave from '../components/ReglasClave'
import { EnvironmentOutlined, LockOutlined, UserOutlined } from '@ant-design/icons'

interface Props {
  alEntrar: (sesion: Sesion) => void
}

// Marco del ingreso, a pantalla completa (estilos .login-* en main.css):
// - a la izquierda, la foto de un avion de la FAE con un velo azul y el titulo abajo;
// - a la derecha, un panel blanco con el formulario.
function MarcoIngreso({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="login-fondo">
      <div className="login-escena">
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

// Ingreso a la app, como el del sistema anterior (pestanas Usuario y Mantenimiento):
// - Tecnico: elige su nombre y escribe su clave (migracion 032). Si todavia no tiene (primera vez o
//   se la restablecio el administrador), aqui mismo la crea. Ve "Ingreso de tickets".
// - Administrador: usuario y clave (cifrada en la base, migracion 017). Ve todo.
//   "¿Olvido su clave?": usuario + codigo de recuperacion + clave nueva (migracion 018).
function Login({ alEntrar }: Props): React.JSX.Element {
  const { modal } = App.useApp()
  const [pestana, setPestana] = useState('usuario')
  // Formulario "¿Olvido su clave?"
  const [recuperando, setRecuperando] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  const [tecnicoId, setTecnicoId] = useState<number | undefined>()
  // Si el tecnico elegido ya tiene clave (032); null mientras no se sabe
  const [tieneClave, setTieneClave] = useState<boolean | null>(null)
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [entrando, setEntrando] = useState(false)
  // "¿En que reparto esta?" (2026-11-30, pedido del ingeniero de TICs): el reparto del TICs de esta
  // PC. Los tickets de Altas sacan su N.º de ese reparto. Queda recordado en esta PC.
  const [repartos, setRepartos] = useState<ItemEscalafon[]>([])
  const [repartoPc, setRepartoPc] = useState<number | null>(null)
  useEffect(() => {
    let vigente = true
    Promise.all([window.api.listarRepartos(), window.api.repartoPc()])
      .then(([lista, actual]) => {
        if (!vigente) return
        setRepartos(lista)
        setRepartoPc(actual)
      })
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [])

  useEffect(() => {
    if (pestana !== 'tecnico') return
    let vigente = true
    window.api
      .listarTecnicos()
      .then((lista) => {
        if (vigente) setTecnicos(lista)
      })
      .catch(() => {
        if (vigente) setError('No se pudo cargar la lista de técnicos. Solicite ayuda a TICs.')
      })
    return () => {
      vigente = false
    }
  }, [pestana])

  async function elegirTecnico(id: number): Promise<void> {
    setTecnicoId(id)
    setTieneClave(null)
    setClave('')
    setNueva('')
    setRepetida('')
    setError('')
    try {
      setTieneClave((await window.api.estadoTecnico(id)).tieneClave)
    } catch (err) {
      setError(limpiarError(err))
    }
  }

  // Tecnico sin clave: la crea aqui (nueva y repetida, con las reglas de clave segura)
  const creaClave = pestana === 'tecnico' && tieneClave === false
  const listo =
    (pestana === 'usuario' || repartoPc !== null) &&
    (pestana === 'tecnico'
      ? !!tecnicoId &&
        tieneClave !== null &&
        (tieneClave ? !!clave : claveSegura(nueva) && nueva === repetida)
      : (pestana !== 'usuario' || /^\d{10}$/.test(usuario.trim())) && !!usuario.trim() && !!clave)

  async function entrar(): Promise<void> {
    if (!listo) return
    setEntrando(true)
    setError('')
    try {
      // Tecnico o administrador: primero se guarda en que reparto esta esta PC
      if (pestana !== 'usuario' && repartoPc !== null) await window.api.guardarRepartoPc(repartoPc)
      alEntrar(
        pestana === 'usuario'
          ? await window.api.entrarUsuario(usuario, clave)
          : pestana === 'admin'
            ? await window.api.entrarAdministrador(usuario, clave)
            : creaClave
              ? await window.api.crearClaveTecnico(tecnicoId as number, nueva)
              : await window.api.entrarTecnico(tecnicoId as number, clave)
      )
    } catch (err) {
      setError(limpiarError(err))
      setClave('')
    } finally {
      setEntrando(false)
    }
  }

  const recuperacionLista =
    !!usuario.trim() && !!codigo.trim() && claveSegura(nueva) && nueva === repetida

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

  // "¿Olvido su clave?": se pone una clave nueva con el codigo de recuperacion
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
          <Form.Item label="Clave nueva" required style={{ marginBottom: 0 }}>
            <Input.Password
              variant="filled"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
            />
          </Form.Item>
          <ReglasClave clave={nueva} />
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
      <div className="login-indicacion">
        {pestana === 'usuario'
          ? 'Escriba su cédula y su clave para pedir ayuda'
          : 'Ingrese con su cuenta'}
      </div>
      <Segmented
        block
        size="large"
        value={pestana}
        onChange={(valor) => {
          setPestana(valor)
          setError('')
          setUsuario('')
          setClave('')
        }}
        options={[
          { value: 'usuario', label: 'Usuario' },
          { value: 'tecnico', label: 'Técnico' },
          { value: 'admin', label: 'Administrador' }
        ]}
        style={{ marginBottom: 24 }}
      />

      {pestana !== 'usuario' && (
        <Form layout="vertical" size="large">
          <Form.Item
            label="¿En qué reparto está?"
            extra="Los tickets que genere salen con la numeración de este reparto."
          >
            <Select
              showSearch
              variant="filled"
              value={repartoPc}
              onChange={setRepartoPc}
              optionFilterProp="label"
              placeholder="Elija el reparto"
              options={repartos.map((r) => ({ value: r.id, label: r.nombre }))}
              suffixIcon={<EnvironmentOutlined />}
            />
          </Form.Item>
        </Form>
      )}
      {pestana === 'tecnico' ? (
        <Form layout="vertical" size="large">
          <Form.Item label="Técnico">
            <Select
              showSearch
              variant="filled"
              value={tecnicoId}
              onChange={elegirTecnico}
              optionFilterProp="label"
              placeholder="Elija su nombre"
              options={tecnicos.map((t) => ({ value: t.id, label: t.nombres }))}
              autoFocus
            />
          </Form.Item>
          {tieneClave === true && (
            <Form.Item label="Clave">
              <Input.Password
                variant="filled"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                placeholder="Su clave"
                prefix={<LockOutlined />}
                onPressEnter={entrar}
                autoFocus
              />
            </Form.Item>
          )}
          {/* Primera vez, o clave restablecida por el administrador: la crea aqui */}
          {tieneClave === false && (
            <>
              <Alert
                type="info"
                showIcon
                style={{ marginBottom: 16 }}
                title="Todavía no tiene clave. Cree la suya para entrar; la usará desde ahora."
              />
              <Form.Item label="Clave nueva" style={{ marginBottom: 0 }}>
                <Input.Password
                  variant="filled"
                  value={nueva}
                  onChange={(e) => setNueva(e.target.value)}
                  prefix={<LockOutlined />}
                  autoFocus
                />
              </Form.Item>
              <ReglasClave clave={nueva} />
              <Form.Item
                label="Repita la clave nueva"
                help={repetida && repetida !== nueva ? 'No coincide con la clave nueva' : undefined}
                validateStatus={repetida && repetida !== nueva ? 'error' : undefined}
              >
                <Input.Password
                  variant="filled"
                  value={repetida}
                  onChange={(e) => setRepetida(e.target.value)}
                  prefix={<LockOutlined />}
                  onPressEnter={entrar}
                />
              </Form.Item>
            </>
          )}
        </Form>
      ) : (
        <Form layout="vertical" size="large">
          <Form.Item label={pestana === 'usuario' ? 'Cédula' : 'Usuario'}>
            <Input
              variant="filled"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder={pestana === 'usuario' ? 'Su cédula de 10 dígitos' : 'Su usuario'}
              autoFocus
              inputMode={pestana === 'usuario' ? 'numeric' : undefined}
              maxLength={pestana === 'usuario' ? 10 : undefined}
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
          {pestana === 'admin' && (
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
          )}
          {pestana === 'usuario' && (
            <Typography.Paragraph type="secondary">
              La primera vez, su clave es su número de cédula. Al entrar podrá elegir su propia
              clave.
            </Typography.Paragraph>
          )}
        </Form>
      )}

      {error && <Alert type="error" showIcon title={error} style={{ marginTop: 16 }} />}
      <RestaurarDesdeInicio />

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
        {creaClave ? 'Crear clave e ingresar' : 'Ingresar'}
      </Button>

      <div className="login-separador" />
      <div className="login-pie">
        {pestana === 'tecnico' && (
          <span>¿Olvidó su clave? Pida al administrador que se la restablezca. </span>
        )}
        <Button type="link" size="small" style={{ padding: 0 }} onClick={() => window.close()}>
          Salir
        </Button>
      </div>
    </MarcoIngreso>
  )
}

export default Login
