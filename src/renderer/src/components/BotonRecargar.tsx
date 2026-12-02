import BotonConAyuda from './BotonConAyuda'
import { ReloadOutlined } from '@ant-design/icons'

// Boton unico para volver a cargar una lista (2026-11-30, guia de botones): solo el icono, con la
// nota "Actualizar datos" al pasar el mouse. Reemplaza "Actualizar lista", "Actualizar estado",
// "Actualizar rastreo" y "Volver a cargar", que hacian lo mismo con nombres distintos.
// mostrarTexto permite identificar la accion sin conocer el icono.
function BotonRecargar({
  onClick,
  cargando = false,
  disabled = false,
  mostrarTexto = false,
  className
}: {
  onClick: () => void
  cargando?: boolean
  disabled?: boolean
  mostrarTexto?: boolean
  className?: string
}): React.JSX.Element {
  return (
    <BotonConAyuda
      ayuda={mostrarTexto ? undefined : 'Actualizar datos'}
      icon={<ReloadOutlined />}
      aria-label="Actualizar datos"
      className={className}
      loading={cargando}
      disabled={disabled}
      onClick={onClick}
    >
      {mostrarTexto ? 'Actualizar datos' : undefined}
    </BotonConAyuda>
  )
}

export default BotonRecargar
