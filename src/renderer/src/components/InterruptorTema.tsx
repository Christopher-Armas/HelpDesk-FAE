import { useLayoutEffect, useRef, useState } from 'react'
import { MoonOutlined, SunOutlined } from '@ant-design/icons'
import { useTema, type Tema } from '../utils/tema'

// Interruptor de modo noche en el menu del perfil: una pildora con "Oscuro" y "Claro"; la parte
// elegida va rellena (estilos en main.css, "Interruptor de tema").
// Desde el 2026-11-30 el relleno es una pieza aparte que se desliza hasta la opcion elegida y el
// icono gira al elegirse. La primera vez se coloca sin animar, para que no "entre" al abrir el menu.
const OPCIONES: { valor: Tema; texto: string; icono: React.ReactNode }[] = [
  { valor: 'oscuro', texto: 'Oscuro', icono: <MoonOutlined /> },
  { valor: 'claro', texto: 'Claro', icono: <SunOutlined /> }
]

function InterruptorTema(): React.JSX.Element {
  const { tema, cambiar } = useTema()
  const botones = useRef<Record<string, HTMLButtonElement | null>>({})
  const caja = useRef<HTMLDivElement | null>(null)
  const [relleno, setRelleno] = useState<{ x: number; ancho: number } | null>(null)
  const [animar, setAnimar] = useState(false)

  // Se mide al elegir y cada vez que cambia el tamano del interruptor (2026-12-01): al abrir el
  // menu por primera vez despues de iniciar, la medida salia en cero (el menu aun no tenia su
  // ancho) y el relleno no se veia hasta cambiar de modo.
  useLayoutEffect(() => {
    let id = 0
    const medir = (): void => {
      const b = botones.current[tema]
      if (!b || b.offsetWidth === 0) return
      setRelleno({ x: b.offsetLeft, ancho: b.offsetWidth })
      // Activa la animacion despues de la primera colocacion
      cancelAnimationFrame(id)
      id = requestAnimationFrame(() => setAnimar(true))
    }
    medir()
    const observador = new ResizeObserver(medir)
    if (caja.current) observador.observe(caja.current)
    return () => {
      observador.disconnect()
      cancelAnimationFrame(id)
    }
  }, [tema])

  return (
    <div
      ref={caja}
      className={`interruptor-tema${animar ? ' animado' : ''}`}
      role="radiogroup"
      aria-label="Modo de pantalla"
    >
      {relleno && (
        <span
          className="interruptor-relleno"
          aria-hidden
          style={{ width: relleno.ancho, transform: `translateX(${relleno.x}px)` }}
        />
      )}
      {OPCIONES.map((o) => (
        <button
          key={o.valor}
          ref={(el) => {
            botones.current[o.valor] = el
          }}
          type="button"
          role="radio"
          aria-checked={tema === o.valor}
          className={tema === o.valor ? 'elegido' : undefined}
          onClick={() => cambiar(o.valor)}
        >
          <span className="interruptor-icono">{o.icono}</span>
          <span>{o.texto}</span>
        </button>
      ))}
    </div>
  )
}

export default InterruptorTema
