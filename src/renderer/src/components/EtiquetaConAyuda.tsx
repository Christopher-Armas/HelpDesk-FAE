import { Tooltip } from 'antd'
import { InfoCircleOutlined } from '@ant-design/icons'

// La ayuda comparte el Tooltip de los botones. No altera el control ni sus mensajes de validacion.
export default function EtiquetaConAyuda({
  ayuda,
  children
}: {
  ayuda: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element {
  if (!ayuda) return <>{children}</>
  return (
    <Tooltip title={ayuda}>
      <span className="etiqueta-con-ayuda" tabIndex={0}>
        {children}
        <InfoCircleOutlined aria-hidden="true" />
      </span>
    </Tooltip>
  )
}
