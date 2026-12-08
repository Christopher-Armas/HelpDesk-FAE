import BotonConAyuda from './BotonConAyuda'
import { Dropdown } from 'antd'
import { DownOutlined, KeyOutlined, LogoutOutlined } from '@ant-design/icons'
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
  const iniciales = nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra[0])
    .join('')
    .toLocaleUpperCase('es')
  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={{
        items: [
          {
            key: 'clave',
            icon: <KeyOutlined />,
            label: <span>Cambiar clave</span>,
            disabled: ocupado
          },
          { type: 'divider' },
          {
            key: 'salir',
            icon: <LogoutOutlined />,
            label: <span>Cerrar sesión</span>,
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
      <BotonConAyuda
        ayuda="Opciones de cuenta"
        className="boton-perfil"
        aria-label="Menú de perfil"
      >
        <span className="perfil-avatar" aria-hidden="true">
          {iniciales}
        </span>
        <span className="perfil-textos">
          <span className="perfil-nombre">{nombre}</span>
          <span className="perfil-rol">{rol}</span>
        </span>
        <DownOutlined style={{ fontSize: 11 }} />
      </BotonConAyuda>
    </Dropdown>
  )
}

export default MenuPerfil
