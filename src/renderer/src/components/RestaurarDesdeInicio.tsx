import { useEffect, useState } from 'react'
import { Alert, Button, message } from 'antd'
import { SafetyCertificateOutlined } from '@ant-design/icons'
import { limpiarError } from '../utils/formato'

// En la pantalla de inicio, cuando no hay conexión con la base (2026-11-18): si la base está dañada
// no se puede iniciar sesión, así que aquí se puede abrir el asistente de restauración. Solo aparece
// en la PC servidor; el asistente pide la frase del respaldo, que guarda el jefe de TICs.
function RestaurarDesdeInicio(): React.JSX.Element | null {
  const [conectado, setConectado] = useState(true)
  const [servidor, setServidor] = useState(false)
  const [aviso, contexto] = message.useMessage()

  useEffect(() => {
    window.api
      .puedeRestaurar()
      .then(setServidor)
      .catch(() => setServidor(false))
    window.api
      .estadoConexion()
      .then(setConectado)
      .catch(() => setConectado(false))
    return window.api.alCambiarConexion(setConectado)
  }, [])

  if (conectado || !servidor) return null

  async function abrir(): Promise<void> {
    try {
      await window.api.abrirRestauracion('inicio')
      aviso.info('Se abrió el asistente de restauración. Siga sus ventanas.', 8)
    } catch (err) {
      aviso.error(limpiarError(err))
    }
  }

  return (
    <>
      {contexto}
      <Alert
        type="error"
        showIcon
        style={{ marginTop: 16, textAlign: 'left' }}
        title="No hay conexión con la base de datos"
        description={
          <>
            Si esta PC servidor está encendida y la base sigue sin responder, puede estar dañada. Se
            puede recuperar con el último respaldo (pide la frase del respaldo).
            <div style={{ marginTop: 8 }}>
              <Button danger icon={<SafetyCertificateOutlined />} onClick={abrir}>
                Restaurar el sistema
              </Button>
            </div>
          </>
        }
      />
    </>
  )
}

export default RestaurarDesdeInicio
