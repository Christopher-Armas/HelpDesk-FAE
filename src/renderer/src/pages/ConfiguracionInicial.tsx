import AyudaControl from '../components/AyudaControl'
import BotonConAyuda from '../components/BotonConAyuda'
import { useState } from 'react'
import { Button, Alert, Card, Input, Radio, Space, Typography } from 'antd'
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
        <AyudaControl ayuda="TICs debe indicar si esta computadora será cliente o equipo principal del sistema.">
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
        </AyudaControl>

        <Typography.Text strong style={{ fontSize: 15 }}>
          2. Clave de conexión
        </Typography.Text>

        <AyudaControl ayuda="Clave de conexión que prepara TICs para esta computadora. No es la clave de su cuenta de usuario.">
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
        </AyudaControl>

        {trabajando && rol === 'tecnico' && !servidor.trim() && (
          <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
            {
              <span style={{ fontSize: 15 }}>
                Buscando la PC servidor en la red de la oficina (unos segundos)...
              </span>
            }
          </Typography.Paragraph>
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
                <Typography.Text type="secondary">IP del servidor:</Typography.Text>
                <AyudaControl ayuda="Dirección IP del equipo principal indicada por TICs. Use esta opción solo si la búsqueda automática no lo encuentra.">
                  <Input
                    placeholder="Por ejemplo: 192.168.0.246"
                    value={servidor}
                    onChange={(e) => {
                      setServidor(e.target.value)
                      setResultado(null)
                    }}
                    style={{ marginTop: 6, maxWidth: 260, display: 'block' }}
                  />
                </AyudaControl>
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
          <BotonConAyuda
            ayuda="Comprueba si esta computadora puede conectarse con los datos indicados; todavía no los guarda."
            size="large"
            onClick={probar}
            loading={probando}
            disabled={!completo || guardando}
          >
            Probar la conexión
          </BotonConAyuda>
          <BotonConAyuda
            ayuda="Guarda la conexión comprobada en esta computadora y continúa con el ingreso."
            type="primary"
            size="large"
            icon={<CheckCircleOutlined />}
            onClick={guardar}
            loading={guardando}
            disabled={!completo || probando}
          >
            Guardar y entrar
          </BotonConAyuda>
        </Space>
      </Card>
    </div>
  )
}

export default ConfiguracionInicial
