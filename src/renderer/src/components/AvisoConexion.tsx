import { useEffect, useState } from 'react'
import { Alert, message } from 'antd'

// Franja roja arriba de la pantalla cuando el servidor no responde (red caída o servidor apagado).
// Se quita sola cuando vuelve la conexión (conexion.ts revisa cada 10 segundos).
function AvisoConexion(): React.JSX.Element | null {
  const [conectado, setConectado] = useState(true)
  const [mensaje, contextoMensaje] = message.useMessage()

  useEffect(() => {
    window.api
      .estadoConexion()
      .then(setConectado)
      .catch(() => setConectado(false))
    return window.api.alCambiarConexion((ahora) => {
      setConectado(ahora)
      if (ahora) mensaje.success('Se restableció la conexión con el servidor')
    })
  }, [mensaje])

  return (
    <>
      {contextoMensaje}
      {!conectado && (
        <Alert
          type="error"
          showIcon
          banner
          title="Sin conexión con el servidor"
          description="Revise el cable de red o que la PC servidor esté encendida. El sistema se reconecta solo; no cierre la app."
        />
      )}
    </>
  )
}

export default AvisoConexion
