// Titulo de una pantalla o de un recuadro al estilo de los widgets de Windows (pedido de Rosa,
// 2026-11-12): un icono de color en un cuadrito y el texto al lado. El color sale de --widget (azul
// si no se pone). Estilos widget-titulo y widget-icono en main.css.
function TituloWidget({
  icono,
  children
}: {
  icono: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <span className="widget-titulo">
      <span className="widget-icono">{icono}</span>
      {children}
    </span>
  )
}

export default TituloWidget
