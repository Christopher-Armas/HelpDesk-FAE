import { ArrowLeftOutlined } from '@ant-design/icons'

// Boton para volver (2026-11-30, pedido de Christopher): un circulo oscuro con la flecha y, al lado,
// a donde vuelve. Estilos en main.css, "Boton para volver".
function BotonVolver({
  texto,
  onClick,
  disabled = false
}: {
  texto: string
  onClick: () => void
  disabled?: boolean
}): React.JSX.Element {
  return (
    <button type="button" className="boton-volver" onClick={onClick} disabled={disabled}>
      <span className="boton-volver-circulo" aria-hidden>
        <ArrowLeftOutlined />
      </span>
      <span>{texto}</span>
    </button>
  )
}

export default BotonVolver
