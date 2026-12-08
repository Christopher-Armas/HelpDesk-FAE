import { useState } from 'react'
import { App as AntApp } from 'antd'
import { UsbOutlined } from '@ant-design/icons'
import BotonConAyuda from './BotonConAyuda'
import { limpiarError } from '../utils/formato'

// Guarda en una USB o carpeta lo que necesitan las demas PCs: el instalador y la conexion publica de
// este servidor. Al instalar desde ahi, cada PC encuentra este servidor sola.
function BotonCopiaClientes(): React.JSX.Element {
  const { modal } = AntApp.useApp()
  const [guardando, setGuardando] = useState(false)

  async function guardar(): Promise<void> {
    setGuardando(true)
    try {
      const carpeta = await window.api.copiaParaClientes()
      if (carpeta) {
        modal.success({
          title: 'Copia lista',
          content: (
            <>
              <p>
                Quedó en: <b>{carpeta}</b>
              </p>
              <p>
                En cada PC abra el instalador desde esa carpeta, sin separar los dos archivos, y
                elija Cliente.
              </p>
            </>
          )
        })
      }
    } catch (err) {
      modal.error({ title: 'No se guardó la copia', content: limpiarError(err) })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <BotonConAyuda
      ayuda="Guarda el instalador y la conexión de este servidor en una memoria USB. No lleva claves."
      icon={<UsbOutlined />}
      loading={guardando}
      onClick={guardar}
    >
      Guardar instalador para las demás PCs
    </BotonConAyuda>
  )
}

export default BotonCopiaClientes
