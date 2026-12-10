import { useEffect, useState } from 'react'
import { Alert, message } from 'antd'
import type { EstadoBase } from '../../../shared/versionBase'

// Franja roja arriba de la pantalla cuando el servidor no responde (red caida o servidor apagado).
// Se quita sola cuando vuelve la conexion (conexion.ts revisa cada 10 segundos).
// Desde el 2026-12-10 tambien avisa si la base del servidor no tiene la ultima migracion que necesita
// esta version (versionBase.ts): asi no se descubre a la mitad de una pantalla con un error de la base.
function AvisoConexion(): React.JSX.Element | null {
  const [conectado, setConectado] = useState(true)
  const [base, setBase] = useState<EstadoBase | null>(null)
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

  // Una vez al entrar y cada vez que vuelve la conexion (la base pudo actualizarse mientras tanto)
  useEffect(() => {
    if (!conectado) return
    let vigente = true
    window.api
      .estadoBase()
      .then((b) => vigente && setBase(b))
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [conectado])

  const numero = (n: number): string => String(n).padStart(3, '0')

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
      {conectado && base && !base.alDia && (
        <Alert
          type="error"
          showIcon
          banner
          title="La base de datos del servidor no está al día con esta versión de HelpDesk"
          description={`Esta versión necesita la actualización ${numero(base.necesita)} de la base${
            base.ultima ? ` y el servidor tiene hasta la ${numero(base.ultima)}` : ''
          }. Algunas opciones pueden fallar. Avise a TICs para que actualice la base (las migraciones que faltan y db/usuario_app.sql).`}
        />
      )}
    </>
  )
}

export default AvisoConexion
