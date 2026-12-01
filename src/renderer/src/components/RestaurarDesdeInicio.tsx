import BotonConAyuda from './BotonConAyuda'
import { useEffect, useState } from 'react'
import { Alert, message } from 'antd'
import { SafetyCertificateOutlined } from '@ant-design/icons'
import { limpiarError } from '../utils/formato'

// En la pantalla de inicio, cuando no hay conexion con la base (2026-11-18): si la base esta danada
// no se puede iniciar sesion, asi que aqui se puede abrir el asistente de restauracion. Solo aparece
// en la PC servidor; el asistente pide la frase del respaldo, que guarda el jefe de TICs.
function RestaurarDesdeInicio(): React.JSX.Element | null {
  const [conectado, setConectado] = useState(true)
  const [servidor, setServidor] = useState(false)
  const [abriendo, setAbriendo] = useState(false)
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
    setAbriendo(true)
    try {
      await window.api.abrirRestauracion('inicio')
      aviso.success({
        content: (
          <span style={{ fontSize: 16 }}>
            Se abrió el asistente de restauración. Siga sus ventanas.
          </span>
        ),
        duration: 10
      })
    } catch (err) {
      // Si la ventana no se abrio, el mensaje dice como abrirlo a mano: que se alcance a leer
      aviso.error({
        content: <span style={{ fontSize: 16 }}>{limpiarError(err)}</span>,
        duration: 30
      })
    } finally {
      setAbriendo(false)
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
              <BotonConAyuda
                ayuda="Abre el asistente para recuperar el sistema desde un respaldo. El asistente pedirá confirmar antes de restaurar."
                danger
                size="large"
                icon={<SafetyCertificateOutlined />}
                loading={abriendo}
                onClick={abrir}
              >
                {abriendo ? 'Abriendo la ventana...' : 'Restaurar el sistema'}
              </BotonConAyuda>
            </div>
          </>
        }
      />
    </>
  )
}

export default RestaurarDesdeInicio
