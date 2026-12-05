import ImagenBase from './ImagenBase'

export default function MarcaMenu(): React.JSX.Element {
  return (
    <div className="marca">
      <ImagenBase clave="icono_app" alt="Sello de la FAE" />
      <div>
        <span className="marca-nombre">HelpDesk TI</span>
        <span className="marca-unidad">DIRACE • FAE</span>
      </div>
    </div>
  )
}
