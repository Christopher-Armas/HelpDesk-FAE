import { Tooltip } from 'antd'
import { InfoCircleOutlined } from '@ant-design/icons'

// Titulo de una pantalla o de un recuadro al estilo de los widgets de Windows:
// un icono de color en un cuadrito y el texto al lado. El color sale de --widget (azul
// si no se pone). Estilos widget-titulo y widget-icono en main.css.
// ayuda (2026-11-30, pulido): la explicacion de la pantalla va en un (i) al lado del titulo y
// sale al pasar el mouse, en vez de un parrafo largo que se lee una sola vez y ocupa espacio.
function TituloWidget({
  icono,
  imagen,
  children,
  ayuda
}: {
  icono?: React.ReactNode
  // Dibujo en vez del icono (Reporte de equipos)
  imagen?: string
  children: React.ReactNode
  ayuda?: React.ReactNode
}): React.JSX.Element {
  return (
    <span className="widget-titulo">
      {imagen ? (
        <img className="widget-dibujo" src={imagen} alt="" draggable={false} />
      ) : (
        <span className="widget-icono">{icono}</span>
      )}
      {children}
      {ayuda && (
        <Tooltip title={ayuda} placement="bottomLeft" styles={{ root: { maxWidth: 440 } }}>
          <InfoCircleOutlined
            className="titulo-ayuda"
            aria-label="Qué es esta pantalla"
            tabIndex={0}
          />
        </Tooltip>
      )}
    </span>
  )
}

export default TituloWidget
