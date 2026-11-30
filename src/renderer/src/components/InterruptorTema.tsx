import { MoonOutlined, SunOutlined } from '@ant-design/icons'
import { useTema, type Tema } from '../utils/tema'

// Interruptor de modo noche en la cabecera: una pildora con "Oscuro" y "Claro"; la parte elegida
// va rellena (estilos en main.css, "Interruptor de tema").
const OPCIONES: { valor: Tema; texto: string; icono: React.ReactNode }[] = [
  { valor: 'oscuro', texto: 'Oscuro', icono: <MoonOutlined /> },
  { valor: 'claro', texto: 'Claro', icono: <SunOutlined /> }
]

function InterruptorTema(): React.JSX.Element {
  const { tema, cambiar } = useTema()
  return (
    <div className="interruptor-tema" role="radiogroup" aria-label="Modo de pantalla">
      {OPCIONES.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={tema === o.valor}
          className={tema === o.valor ? 'elegido' : undefined}
          onClick={() => cambiar(o.valor)}
        >
          {o.icono}
          <span>{o.texto}</span>
        </button>
      ))}
    </div>
  )
}

export default InterruptorTema
