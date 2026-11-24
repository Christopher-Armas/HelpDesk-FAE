import { useState } from 'react'
import { Alert, Button, Card, Input, Radio, Space, Typography } from 'antd'
import { CheckCircleOutlined, DesktopOutlined, DatabaseOutlined } from '@ant-design/icons'
import { limpiarError } from '../utils/formato'
import type { EstadoConfiguracion, RolPc } from '../../../shared/configuracionInicial'

// La preparacion se muestra aparte para TICs. El personal recibe una indicacion simple y no
// necesita conocer los datos de conexion. La configuracion anterior puede sugerir el rol.

interface Props {
  estado: EstadoConfiguracion
}

function ConfiguracionInicial({ estado }: Props): React.JSX.Element {
  const [preparacion, setPreparacion] = useState(false)
  const [rol, setRol] = useState<RolPc>(estado.rol ?? 'tecnico')
  // La IP del servidor no se pide: se busca sola en la red (nadie en la oficina la sabe). Escribirla
  // a mano queda escondido, solo si TICs lo indica.
  const [servidor, setServidor] = useState('')
  const [ipAMano, setIpAMano] = useState(false)
  const [clave, setClave] = useState('')
  const [probando, setProbando] = useState(false)
  const [resultado, setResultado] = useState<{ bien: boolean; texto: string } | null>(null)
  const [guardando, setGuardando] = useState(false)

  const datos = { rol, servidor, clave }

  async function probar(): Promise<void> {
    setProbando(true)
    setResultado(null)
    try {
      const r = await window.api.probarConfiguracion(datos)
      setResultado(
        r.falla
          ? { bien: false, texto: r.falla }
          : {
              bien: true,
              texto:
                rol === 'servidor'
                  ? 'Conecta bien con la base de esta PC.'
                  : `Se encontró el servidor (${r.servidor}) y conecta bien.`
            }
      )
    } catch (err) {
      setResultado({ bien: false, texto: limpiarError(err) })
    } finally {
      setProbando(false)
    }
  }

  async function guardar(): Promise<void> {
    setGuardando(true)
    setResultado(null)
    try {
      const encontrado = await window.api.guardarConfiguracion(datos)
      setResultado({
        bien: true,
        texto:
          rol === 'servidor'
            ? 'Guardado. El HelpDesk se vuelve a abrir...'
            : `Se conectó al servidor (${encontrado}). El HelpDesk se vuelve a abrir...`
      })
    } catch (err) {
      setResultado({ bien: false, texto: limpiarError(err) })
      setGuardando(false)
    }
  }

  // Basta la clave: la IP, si no se escribe, se busca sola
  const completo = clave.length > 0
  const trabajando = probando || guardando

  if (!preparacion) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 16px' }}>
        <Card style={{ width: '100%', maxWidth: 520 }}>
          <Typography.Title level={3}>Esta PC necesita preparación</Typography.Title>
          <Typography.Paragraph>
            Pida a TICs que deje listo HelpDesk en esta computadora. Después podrá entrar con su
            cédula y su clave.
          </Typography.Paragraph>
          <Typography.Paragraph type="secondary">
            Usted no necesita configurar nada.
          </Typography.Paragraph>
          <Button onClick={() => setPreparacion(true)}>Preparación de TICs</Button>
        </Card>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 16px' }}>
      <Card style={{ width: '100%', maxWidth: 560 }}>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Preparación de esta PC · TICs
        </Typography.Title>
        <Typography.Paragraph style={{ fontSize: 15 }}>
          {estado.problema?.includes('dañado')
            ? 'La configuración de esta PC está dañada. Vuelva a configurarla (la anterior se guarda aparte).'
            : 'Es la primera vez que se abre el HelpDesk en esta PC. Complete estos datos una sola vez.'}
        </Typography.Paragraph>

        <Typography.Text strong style={{ fontSize: 15 }}>
          1. Uso de esta computadora
        </Typography.Text>
        <Radio.Group
          value={rol}
          onChange={(e) => {
            setRol(e.target.value)
            setResultado(null)
          }}
          style={{ display: 'block', margin: '8px 0 20px' }}
        >
          <Space orientation="vertical">
            <Radio value="tecnico" style={{ fontSize: 15 }}>
              <DesktopOutlined /> <b>Equipo de trabajo</b>: para solicitar o atender ayuda.
            </Radio>
            <Radio value="servidor" style={{ fontSize: 15 }}>
              <DatabaseOutlined /> <b>Equipo principal</b>: solo la computadora que guarda la
              información del sistema.
            </Radio>
          </Space>
        </Radio.Group>

        <Typography.Text strong style={{ fontSize: 15 }}>
          2. Clave de conexión
        </Typography.Text>
        <Typography.Paragraph type="secondary" style={{ margin: '4px 0 8px' }}>
          Use la clave que guarda el responsable del sistema. Este paso se hace una sola vez.
        </Typography.Paragraph>
        <Input.Password
          size="large"
          value={clave}
          onChange={(e) => {
            setClave(e.target.value)
            setResultado(null)
          }}
          onPressEnter={() => completo && !guardando && guardar()}
          style={{ marginBottom: 20 }}
        />

        {trabajando && rol === 'tecnico' && !servidor.trim() && (
          <Alert
            type="info"
            showIcon
            title={
              <span style={{ fontSize: 15 }}>
                Buscando la PC servidor en la red de la oficina (unos segundos)...
              </span>
            }
            style={{ marginBottom: 16 }}
          />
        )}
        {resultado && (
          <Alert
            type={resultado.bien ? 'success' : 'error'}
            showIcon
            title={<span style={{ fontSize: 15 }}>{resultado.texto}</span>}
            style={{ marginBottom: 16 }}
          />
        )}

        {rol === 'tecnico' && (
          <div style={{ marginBottom: 16 }}>
            {ipAMano ? (
              <>
                <Typography.Text type="secondary">
                  IP de la PC servidor (solo si TICs se la dio; si la deja vacía, se busca sola):
                </Typography.Text>
                <Input
                  placeholder="Por ejemplo: 192.168.0.246"
                  value={servidor}
                  onChange={(e) => {
                    setServidor(e.target.value)
                    setResultado(null)
                  }}
                  style={{ marginTop: 6, maxWidth: 260, display: 'block' }}
                />
              </>
            ) : (
              <Button type="link" style={{ padding: 0 }} onClick={() => setIpAMano(true)}>
                ¿No encuentra el servidor? Escribir la IP a mano (solo si TICs lo indica)
              </Button>
            )}
          </div>
        )}

        <Space wrap>
          <Button disabled={trabajando} onClick={() => setPreparacion(false)}>
            Volver
          </Button>
          <Button
            size="large"
            onClick={probar}
            loading={probando}
            disabled={!completo || guardando}
          >
            Probar la conexión
          </Button>
          <Button
            type="primary"
            size="large"
            icon={<CheckCircleOutlined />}
            onClick={guardar}
            loading={guardando}
            disabled={!completo || probando}
          >
            Guardar y entrar
          </Button>
        </Space>
      </Card>
    </div>
  )
}

export default ConfiguracionInicial
