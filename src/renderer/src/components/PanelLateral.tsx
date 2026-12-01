import { Drawer } from 'antd'

// Panel lateral estandar (2026-12-01, pedido de Christopher: "estandaricemos estas hojas"). Todas
// las fichas que se abren a la derecha usan este: mismo encabezado (X, titulo y una etiqueta o
// acciones a la derecha), dos anchos y pie opcional. Se adapta a ventanas angostas (main.css,
// "Paneles laterales") y empieza debajo de la barra de la ventana, donde la X siempre responde.
// Cierra con la X, con Esc y al pulsar fuera (salvo sinFondo, que deja usar la lista de atras).
const ANCHOS = { normal: 520, amplio: 760 }

function PanelLateral({
  abierto,
  alCerrar,
  titulo,
  extra,
  pie,
  ancho = 'normal',
  sinFondo = false,
  cerrable = true,
  children
}: {
  abierto: boolean
  alCerrar: () => void
  titulo: React.ReactNode
  // A la derecha del titulo: una etiqueta de estado o un boton
  extra?: React.ReactNode
  pie?: React.ReactNode
  ancho?: keyof typeof ANCHOS
  // Sin oscurecer lo de atras, para seguir usando la lista (por ejemplo, asignar uno tras otro)
  sinFondo?: boolean
  // false si el panel trae su propio boton para volver
  cerrable?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Drawer
      open={abierto}
      onClose={alCerrar}
      placement="right"
      size={ANCHOS[ancho]}
      title={titulo}
      extra={extra}
      footer={pie}
      mask={!sinFondo}
      closable={cerrable}
      keyboard
      destroyOnHidden
      rootClassName="panel-lateral"
    >
      {children}
    </Drawer>
  )
}

export default PanelLateral
