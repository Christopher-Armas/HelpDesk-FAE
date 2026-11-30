import { Button, Tooltip } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'

// Boton unico para volver a cargar una lista (2026-11-30, guia de botones): solo el icono, con la
// nota "Actualizar datos" al pasar el mouse. Reemplaza "Actualizar lista", "Actualizar estado",
// "Actualizar rastreo" y "Volver a cargar", que hacian lo mismo con nombres distintos.
function BotonRecargar({
  onClick,
  cargando = false,
  disabled = false
}: {
  onClick: () => void
  cargando?: boolean
  disabled?: boolean
}): React.JSX.Element {
  return (
    <Tooltip title="Actualizar datos">
      <Button
        icon={<ReloadOutlined />}
        aria-label="Actualizar datos"
        loading={cargando}
        disabled={disabled}
        onClick={onClick}
      />
    </Tooltip>
  )
}

export default BotonRecargar
