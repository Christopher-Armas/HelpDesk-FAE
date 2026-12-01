import BotonConAyuda from './BotonConAyuda'
import AyudaControl from './AyudaControl'
import { Dropdown } from 'antd'
import { MoreOutlined } from '@ant-design/icons'

// Menu "mas acciones" de una fila (guia de botones, 2026-11-30): a la vista quedan como mucho 2
// botones y lo demas va en este menu, para no llenar la fila de iconos. No se muestra si esta vacio.
export interface AccionMenu {
  clave: string
  texto: string
  ayuda: string
  icono: React.ReactNode
  peligro?: boolean
  alElegir: () => void
}

function MenuAcciones({ acciones }: { acciones: AccionMenu[] }): React.JSX.Element | null {
  if (acciones.length === 0) return null
  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        items: acciones.map((a) => ({
          key: a.clave,
          label: (
            <AyudaControl ayuda={a.ayuda}>
              <span>{a.texto}</span>
            </AyudaControl>
          ),
          icon: a.icono,
          danger: a.peligro
        })),
        onClick: ({ key }) => acciones.find((a) => a.clave === key)?.alElegir()
      }}
    >
      <BotonConAyuda
        ayuda="Más acciones"
        className="boton-opcion opcion-ver"
        type="text"
        icon={<MoreOutlined />}
        aria-label="Más acciones"
      />
    </Dropdown>
  )
}

export default MenuAcciones
