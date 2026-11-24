import { useEffect, useState } from 'react'
import { Alert, Button, Form, Input, Segmented, Select, Space, Spin, Typography } from 'antd'
import { LockOutlined, UserOutlined } from '@ant-design/icons'
import type { EstadoInicio, IngresoAutomatico } from '../../../shared/inicioAutomatico'
import type { Sesion, Tecnico } from '../../../shared/tipos'
import { limpiarError } from '../utils/formato'

export default function InicioAutomatico({
  alEntrar
}: {
  alEntrar: (sesion: Sesion) => void
}): React.JSX.Element {
  const [estado, setEstado] = useState<EstadoInicio>({
    buscando: true,
    disponible: false,
    mensaje: 'Buscando HelpDesk en la red de la oficina…'
  })
  const [rol, setRol] = useState<IngresoAutomatico['rol']>('usuario')
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [entrando, setEntrando] = useState(false)
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  useEffect(() => {
    if (rol !== 'tecnico' || !estado.disponible) return
    let vigente = true
    window.api
      .tecnicosInicioAutomatico()
      .then((lista) => {
        if (vigente) setTecnicos(lista)
      })
      .catch((err) => {
        if (vigente) setError(limpiarError(err))
      })
    return () => {
      vigente = false
    }
  }, [rol, estado.disponible])
  useEffect(() => {
    let vigente = true
    let reloj: ReturnType<typeof setTimeout>
    const consultar = async (): Promise<void> => {
      try {
        const r = await window.api.estadoInicioAutomatico()
        if (vigente) setEstado(r)
      } catch {
        if (vigente)
          setEstado({
            buscando: false,
            disponible: false,
            mensaje: 'No se pudo conectar. Si continúa, solicite ayuda a TICs.'
          })
      } finally {
        if (vigente) reloj = setTimeout(() => void consultar(), 2500)
      }
    }
    void consultar()
    return () => {
      vigente = false
      clearTimeout(reloj)
    }
  }, [])
  const listo =
    estado.disponible &&
    !entrando &&
    !!clave &&
    (rol === 'admin'
      ? !!usuario.trim()
      : rol === 'tecnico'
        ? /^id:\d+$/.test(usuario)
        : /^\d{10}$/.test(usuario.trim()))
  async function ingresar(): Promise<void> {
    if (!listo) return
    setEntrando(true)
    setError('')
    try {
      const sesion = await window.api.entrarAutomaticamente({ rol, usuario, clave })
      setClave('')
      alEntrar(sesion)
    } catch (err) {
      setError(limpiarError(err))
      setClave('')
    } finally {
      setEntrando(false)
    }
  }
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
        <div className="login-formulario">
          <Typography.Title level={2}>HelpDesk TI</Typography.Title>
          <Space orientation="vertical" size={20} style={{ width: '100%' }}>
            <Space>
              {!estado.disponible && <Spin size="small" />}
              <Typography.Text>{estado.mensaje}</Typography.Text>
            </Space>
            <Segmented
              value={rol}
              disabled={entrando}
              options={[
                { value: 'usuario', label: 'Usuario' },
                { value: 'tecnico', label: 'Técnico' },
                { value: 'admin', label: 'Administrador' }
              ]}
              onChange={(valor) => {
                setRol(valor as IngresoAutomatico['rol'])
                setUsuario('')
                setClave('')
                setError('')
              }}
            />
            <Form layout="vertical" onFinish={() => void ingresar()}>
              <Form.Item
                label={rol === 'admin' ? 'Usuario' : rol === 'tecnico' ? 'Su nombre' : 'Cédula'}
              >
                {rol === 'tecnico' ? (
                  <Select
                    showSearch
                    optionFilterProp="label"
                    value={usuario || undefined}
                    disabled={entrando || !estado.disponible}
                    placeholder="Elija su nombre"
                    onChange={setUsuario}
                    options={tecnicos.map((t) => ({ value: `id:${t.id}`, label: t.nombres }))}
                  />
                ) : (
                  <Input
                    prefix={<UserOutlined />}
                    autoFocus
                    autoComplete="username"
                    value={usuario}
                    disabled={entrando}
                    maxLength={rol === 'admin' ? 100 : 10}
                    inputMode={rol === 'admin' ? 'text' : 'numeric'}
                    onChange={(e) => setUsuario(e.target.value)}
                  />
                )}
              </Form.Item>
              <Form.Item label="Clave">
                <Input.Password
                  prefix={<LockOutlined />}
                  autoComplete="current-password"
                  value={clave}
                  disabled={entrando}
                  onChange={(e) => setClave(e.target.value)}
                />
              </Form.Item>
              {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
              <Button block type="primary" htmlType="submit" loading={entrando} disabled={!listo}>
                Ingresar
              </Button>
            </Form>
            {rol === 'usuario' && (
              <Typography.Paragraph type="secondary">
                La primera vez, su clave es su número de cédula. El programa le pedirá elegir una
                clave propia.
              </Typography.Paragraph>
            )}
            <Typography.Text type="secondary">
              La conexión se prepara automáticamente. No necesita configurar nada.
            </Typography.Text>
          </Space>
        </div>
      </div>
    </div>
  )
}
