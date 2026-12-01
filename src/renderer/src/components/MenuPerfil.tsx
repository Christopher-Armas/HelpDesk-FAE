import { Button, Dropdown } from 'antd'
import { DownOutlined, KeyOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons'
import InterruptorTema from './InterruptorTema'

// Menu de perfil de la barra superior (2026-11-30, pedido de Christopher), el mismo para
// administradores, tecnicos y usuarios solicitantes: el nombre y el rol en el boton; dentro, el modo
// de pantalla (Oscuro / Claro), Cambiar clave y Cerrar sesion.
function MenuPerfil({
  nombre,
  rol,
  alCambiarClave,
  alSalir,
  ocupado = false
}: {
  nombre: string
  rol: string
  alCambiarClave: () => void
  alSalir: () => void
  // Guardando o imprimiendo: no se deja cambiar la clave ni salir
  ocupado?: boolean
}): React.JSX.Element {
  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        items: [
          { key: 'clave', icon: <KeyOutlined />, label: 'Cambiar clave', disabled: ocupado },
          { type: 'divider' },
          {
            key: 'salir',
            icon: <LogoutOutlined />,
            label: 'Cerrar sesión',
            danger: true,
            disabled: ocupado
          }
        ],
        onClick: ({ key }) => (key === 'clave' ? alCambiarClave() : alSalir())
      }}
      popupRender={(menu) => (
        <div className="perfil-desplegable">
          <div className="perfil-tema">
            <span className="perfil-tema-titulo">Modo de pantalla</span>
            <InterruptorTema />
          </div>
          {menu}
        </div>
      )}
    >
      <Button className="boton-perfil" aria-label="Menú de perfil">
        <UserOutlined />
        <span className="perfil-textos">
          <span className="perfil-nombre">{nombre}</span>
          <span className="perfil-rol">{rol}</span>
        </span>
        <DownOutlined style={{ fontSize: 11 }} />
      </Button>
    </Dropdown>
  )
}

export default MenuPerfil
