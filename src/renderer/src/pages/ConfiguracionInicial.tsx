import AyudaControl from '../components/AyudaControl'
import BotonConAyuda from '../components/BotonConAyuda'
import { useState } from 'react'
import { Button, Alert, Card, Input, Space, Typography } from 'antd'
import { CheckCircleOutlined } from '@ant-design/icons'
import { limpiarError } from '../utils/formato'
import type { EstadoConfiguracion } from '../../../shared/configuracionInicial'

// Preparacion de la PC servidor (2026-12-03). Se llega aqui al elegir "Servidor" en TipoDePc: las
// PCs cliente ya no pasan por esta pantalla (buscan solas el servidor y se entra con la cuenta de
// cada persona). El servidor si necesita, una sola vez, la clave de conexion de su base.

interface Props {
  estado: EstadoConfiguracion
  alVolver: () => void
}

function ConfiguracionInicial({ estado, alVolver }: Props): React.JSX.Element {
  const [clave, setClave] = useState('')
  const [probando, setProbando] = useState(false)
  const [resultado, setResultado] = useState<{ bien: boolean; texto: string } | null>(null)
  const [guardando, setGuardando] = useState(false)

  const datos = { rol: 'servidor' as const, servidor: '', clave }

  async function probar(): Promise<void> {
    setProbando(true)
    setResultado(null)
    try {
      const r = await window.api.probarConfiguracion(datos)
      setResultado(
        r.falla
          ? { bien: false, texto: r.falla }
          : { bien: true, texto: 'Conecta bien con la base de esta PC.' }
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

  const completo = clave.length > 0
  const trabajando = probando || guardando

  return (
    <div className="pantalla-inicio">
      <Card style={{ width: '100%', maxWidth: 560 }}>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Preparación del servidor
        </Typography.Title>
        <Typography.Paragraph style={{ fontSize: 15 }}>
          {estado.problema?.includes('dañado')
            ? 'La configuración de esta PC está dañada. Vuelva a configurarla (la anterior se guarda aparte).'
            : 'Esta computadora guardará la información del sistema. Complete este dato una sola vez.'}
        </Typography.Paragraph>

        <Typography.Text strong style={{ fontSize: 15 }}>
          Clave de conexión de la base
        </Typography.Text>
        <AyudaControl ayuda="Clave de la base del HelpDesk en esta computadora, preparada por TICs. No es la clave de su cuenta de usuario.">
          <Input.Password
            size="large"
            value={clave}
            onChange={(e) => {
              setClave(e.target.value)
              setResultado(null)
            }}
            onPressEnter={() => completo && !guardando && guardar()}
            style={{ margin: '8px 0 20px' }}
          />
        </AyudaControl>

        {resultado && (
          <Alert
            type={resultado.bien ? 'success' : 'error'}
            showIcon
            title={<span style={{ fontSize: 15 }}>{resultado.texto}</span>}
            style={{ marginBottom: 16 }}
          />
        )}

        <Space wrap>
          <Button disabled={trabajando} onClick={alVolver}>
            Volver
          </Button>
          <BotonConAyuda
            ayuda="Comprueba si esta computadora conecta con su base; todavía no lo guarda."
            size="large"
            onClick={probar}
            loading={probando}
            disabled={!completo || guardando}
          >
            Probar la conexión
          </BotonConAyuda>
          <BotonConAyuda
            ayuda="Guarda la conexión en esta computadora y vuelve a abrir el HelpDesk."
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
