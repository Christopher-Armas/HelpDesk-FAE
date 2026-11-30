import { ArrowLeftOutlined } from '@ant-design/icons'

// Boton para volver: flecha y, al lado, el nombre de la pantalla a la que vuelve. Desde el
// 2026-11-30 (especificacion UX) es un boton secundario con borde, sin el circulo negro. Estilos en
// main.css, "Boton para volver".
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
