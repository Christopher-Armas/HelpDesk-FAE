import { useEffect, useState } from 'react'
import { Alert, App as AntApp, Button, Card, Steps, Typography } from 'antd'
import { UsbOutlined } from '@ant-design/icons'
import TituloWidget from '../../components/TituloWidget'
import { limpiarError } from '../../utils/formato'

// Hacer Backup externo (antes "Respaldo en USB o disco"; Backup y restauracion, solo
// administrador): la copia que no queda conectada a la PC servidor. Si el disco se dana, la roban o un
// virus la cifra, la USB guardada en el cajon se salva. Un boton: saca un respaldo en ese momento y
// lo copia, con los que falten, a la memoria o disco conectado (copiar_a_usb.ps1). Solo en la PC
// servidor; en las demas lo dice.
interface Props {
  // Mientras la Revision de esta PC corre, y lo que le falta a la PC para esta parte (si falta algo)
  revisando?: boolean
  bloqueo?: string
}

function RespaldoUsb({ revisando, bloqueo }: Props): React.JSX.Element {
  const { message } = AntApp.useApp()
  const [disponible, setDisponible] = useState<boolean | null>(null)
  const [abriendo, setAbriendo] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api
      .puedeRestaurar()
      .then(setDisponible)
      .catch((err) => setError(limpiarError(err)))
  }, [])

  async function copiar(): Promise<void> {
    setAbriendo(true)
    setError('')
    try {
      await window.api.respaldoUsb()
      message.success({
        content: (
          <span style={{ fontSize: 16 }}>
            Se abrió la ventana del backup externo. Siga sus pasos.
          </span>
        ),
        duration: 10
      })
    } catch (err) {
      setError(limpiarError(err))
    } finally {
      setAbriendo(false)
    }
  }

  return (
    <Card
      title={
        <TituloWidget
          icono={<UsbOutlined />}
          ayuda="Guarda una copia del HelpDesk en una memoria USB o disco externo, para tenerla fuera de esta PC. Hágalo una vez a la semana (por ejemplo, el viernes) y guarde la USB en un lugar seguro."
        >
          Hacer Backup externo
        </TituloWidget>
      }
    >
      <Typography.Paragraph>Una copia a la semana, guardada fuera de esta PC.</Typography.Paragraph>

      {disponible && (
        <div style={{ marginBottom: 20 }}>
          <Button
            type="primary"
            size="large"
            icon={<UsbOutlined />}
            loading={abriendo}
            disabled={Boolean(bloqueo) || revisando}
            onClick={copiar}
          >
            {abriendo ? 'Abriendo la ventana...' : 'Sacar un respaldo y copiarlo a la USB'}
          </Button>
        </div>
      )}
      {bloqueo && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16, fontSize: 15 }}
          title="Por ahora no se puede usar en esta PC"
          description={bloqueo}
        />
      )}
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      {disponible === false && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          title="Esta opción solo funciona en la PC servidor del HelpDesk"
          description="Vaya a la PC servidor (donde está la base de datos) y hágalo desde ahí."
        />
      )}

      <Steps
        orientation="vertical"
        size="small"
        current={-1}
        style={{ marginBottom: 16 }}
        items={[
          {
            title: 'Conecte la USB o el disco externo',
            description: 'Si hay varias conectadas, se pregunta en cuál copiar.'
          },
          {
            title: 'Pulse el botón',
            description:
              'Se saca un respaldo de este momento y se copia con los que falten. Se comprueba que cada copia salga igual.'
          },
          {
            title: 'Quite la USB y guárdela',
            description: 'Use "Expulsar" y guárdela lejos de la PC servidor.'
          }
        ]}
      />
      <Alert
        type="info"
        showIcon
        title="Los respaldos van cifrados"
        description="Sin la frase del respaldo nadie puede leerlos, aunque se pierda la USB. Para recuperarlos se usa Restaurar sistema, más abajo en esta misma página."
      />
    </Card>
  )
}

export default RespaldoUsb
