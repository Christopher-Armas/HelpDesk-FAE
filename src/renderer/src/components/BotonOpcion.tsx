import { Button, Tooltip } from 'antd'

// Boton de icono de la columna "Opciones" (estilo de la PC de la oficina, 2026-11-09): un cuadrado
// redondeado con un fondo suave del color de lo que hace; al pasar el mouse se llena de color y dice
// que hace. Christopher pidio usarlos donde se pueda (2026-11-11). Colores en main.css:
// ver azul, imprimir indigo, editar ambar, baja rojo, equipo verde azulado.
export type TipoOpcion = 'ver' | 'imprimir' | 'editar' | 'baja' | 'equipo'

function BotonOpcion({
  tipo,
  titulo,
  icono,
  onClick,
  disabled = false,
  cargando = false
}: {
  tipo: TipoOpcion
  // Que hace, en palabras: sale al pasar el mouse y lo leen los lectores de pantalla
  titulo: string
  icono: React.ReactNode
  onClick: () => void
  disabled?: boolean
  cargando?: boolean
}): React.JSX.Element {
  return (
    <Tooltip title={titulo}>
      <Button
        className={`boton-opcion opcion-${tipo}`}
        type="text"
        icon={icono}
        aria-label={titulo}
        disabled={disabled}
        loading={cargando}
        onClick={onClick}
      />
    </Tooltip>
  )
}

export default BotonOpcion
