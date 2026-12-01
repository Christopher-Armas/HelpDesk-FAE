import { Card, Statistic } from 'antd'
import EtiquetaConAyuda from './EtiquetaConAyuda'

// Una cifra al estilo de los widgets de Windows: icono de color y
// titulo arriba, el numero grande y la explicacion al pasar el mouse por el titulo. La usan los informes,
// Actualizar escalafon y Cargar inventario, para que todas las cifras de la app se vean igual.
// destacar: pinta el numero con el color si es mayor que 0 (por ejemplo, personas que se eliminan).
function CifraWidget({
  titulo,
  valor,
  icono,
  color = '#1677ff',
  sufijo,
  ayuda,
  destacar = false,
  cargando = false
}: {
  titulo: string
  valor: number | string
  icono: React.ReactNode
  color?: string
  sufijo?: string
  ayuda?: string
  destacar?: boolean
  cargando?: boolean
}): React.JSX.Element {
  const resaltado = destacar && typeof valor === 'number' && valor > 0
  return (
    <Card
      size="small"
      className="widget widget-cifra"
      loading={cargando}
      style={{ '--widget': color } as React.CSSProperties}
    >
      <div className="widget-titulo">
        <span className="widget-icono">{icono}</span>
        <EtiquetaConAyuda ayuda={ayuda}>{titulo}</EtiquetaConAyuda>
      </div>
      <Statistic
        value={valor}
        suffix={sufijo}
        styles={resaltado ? { content: { color } } : undefined}
      />
    </Card>
  )
}

export default CifraWidget
