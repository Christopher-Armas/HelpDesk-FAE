import { useNavigate } from 'react-router'
import { BugOutlined, QuestionCircleOutlined } from '@ant-design/icons'
import dibujoProblemas from '../assets/menu/problemas.svg'
import dibujoErrores from '../assets/menu/errores.svg'
import { GrupoTarjetas, PortadaInicio, type TarjetaInicio } from '../components/TarjetasInicio'

// Ayuda (2026-12-02, pedido de Christopher): un solo boton en el menu, como Administracion, que
// abre sus opciones en tarjetas. El registro de errores es solo del administrador.
function Ayuda({
  nombre,
  rol,
  esAdmin
}: {
  nombre: string
  rol: string
  esAdmin: boolean
}): React.JSX.Element {
  const navegar = useNavigate()
  const tarjetas: TarjetaInicio[] = [
    {
      clave: 'problemas',
      icono: QuestionCircleOutlined,
      imagen: dibujoProblemas,
      nombre: 'Problemas comunes',
      detalle: 'Qué hacer cuando algo no funciona',
      ir: () => void navegar('/problemas-comunes')
    },
    ...(esAdmin
      ? [
          {
            clave: 'errores',
            icono: BugOutlined,
            imagen: dibujoErrores,
            nombre: 'Registro de errores',
            detalle: 'Lo que falló en esta PC',
            ir: () => void navegar('/registro-errores')
          }
        ]
      : [])
  ]
  return (
    <div className="inicio">
      <PortadaInicio titulo="AYUDA" nombre={nombre} rol={rol} />
      <GrupoTarjetas titulo="Ayuda" tarjetas={tarjetas} />
    </div>
  )
}

export default Ayuda
