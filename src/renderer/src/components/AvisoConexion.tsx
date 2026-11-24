import { useEffect, useState } from 'react'
import { Alert, message } from 'antd'

// Franja roja arriba de la pantalla cuando el servidor no responde (red caida o servidor apagado).
// Se quita sola cuando vuelve la conexion (conexion.ts revisa cada 10 segundos).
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
          title="Estamos intentando recuperar la conexión"
          description="Mantenga esta ventana abierta. No tiene que configurar nada. Si el aviso continúa, comuníquese con TICs."
        />
      )}
    </>
  )
}

export default AvisoConexion
