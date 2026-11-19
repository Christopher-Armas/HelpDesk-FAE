import { useState } from 'react'
import { Alert, Button, Card, Input, Radio, Space, Typography } from 'antd'
import { CheckCircleOutlined, DesktopOutlined, DatabaseOutlined } from '@ant-design/icons'
import { limpiarError } from '../utils/formato'
import type { EstadoConfiguracion, RolPc } from '../../../shared/configuracionInicial'

// Configuración inicial (2026-11-19): la primera vez que se abre el HelpDesk en una PC, o si su
// configuración se dañó. Pregunta el tipo de PC, la IP del servidor y la clave de conexión; prueba
// la conexión y, si funciona, la guarda (con la clave cifrada) y el HelpDesk se vuelve a abrir.
// Lo que se eligió en el instalador viene ya marcado.

interface Props {
  estado: EstadoConfiguracion
}

function ConfiguracionInicial({ estado }: Props): React.JSX.Element {
  const [rol, setRol] = useState<RolPc>(estado.rol ?? 'tecnico')
  const [servidor, setServidor] = useState(
    estado.servidor && estado.servidor !== '127.0.0.1' ? estado.servidor : ''
  )
  const [clave, setClave] = useState('')
  const [probando, setProbando] = useState(false)
  const [resultado, setResultado] = useState<{ bien: boolean; texto: string } | null>(null)
  const [guardando, setGuardando] = useState(false)

  const datos = { rol, servidor, clave }

  async function probar(): Promise<void> {
    setProbando(true)
    setResultado(null)
    try {
      const falla = await window.api.probarConfiguracion(datos)
      setResultado(
        falla
          ? { bien: false, texto: falla }
          : { bien: true, texto: 'Conecta bien con el servidor.' }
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
      await window.api.guardarConfiguracion(datos)
      setResultado({ bien: true, texto: 'Guardado. El HelpDesk se vuelve a abrir...' })
    } catch (err) {
      setResultado({ bien: false, texto: limpiarError(err) })
      setGuardando(false)
    }
  }

  const completo = clave.length > 0 && (rol === 'servidor' || servidor.trim().length > 0)

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 16px' }}>
      <Card style={{ width: '100%', maxWidth: 560 }}>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Configuración inicial del HelpDesk
        </Typography.Title>
        <Typography.Paragraph style={{ fontSize: 15 }}>
          {estado.problema?.includes('dañado')
            ? 'La configuración de esta PC está dañada. Vuelva a configurarla (la anterior se guarda aparte).'
            : 'Es la primera vez que se abre el HelpDesk en esta PC. Complete estos datos una sola vez.'}
        </Typography.Paragraph>

        <Typography.Text strong style={{ fontSize: 15 }}>
          1. ¿Qué tipo de PC es esta?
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
              <DesktopOutlined /> <b>PC de técnico</b>: se conecta a la PC servidor para registrar y
              atender tickets.
            </Radio>
            <Radio value="servidor" style={{ fontSize: 15 }}>
              <DatabaseOutlined /> <b>PC servidor</b> (administrador): aquí está la base de datos;
              tiene además el backup y la restauración.
            </Radio>
          </Space>
        </Radio.Group>

        {rol === 'tecnico' && (
          <>
            <Typography.Text strong style={{ fontSize: 15 }}>
              2. IP de la PC servidor
            </Typography.Text>
            <Input
              size="large"
              placeholder="Por ejemplo: 192.168.0.246"
              value={servidor}
              onChange={(e) => {
                setServidor(e.target.value)
                setResultado(null)
              }}
              style={{ margin: '8px 0 20px' }}
            />
          </>
        )}

        <Typography.Text strong style={{ fontSize: 15 }}>
          {rol === 'tecnico' ? '3' : '2'}. Clave de conexión
        </Typography.Text>
        <Typography.Paragraph type="secondary" style={{ margin: '4px 0 8px' }}>
          La da TICs (usuario helpdesk_app). Se guarda cifrada: solo sirve en esta PC.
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

        {resultado && (
          <Alert
            type={resultado.bien ? 'success' : 'error'}
            showIcon
            title={<span style={{ fontSize: 15 }}>{resultado.texto}</span>}
            style={{ marginBottom: 16 }}
          />
        )}

        <Space wrap>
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
