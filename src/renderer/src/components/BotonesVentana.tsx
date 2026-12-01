import { useEffect, useState } from 'react'

// Botones de minimizar, maximizar o restaurar y cerrar, en una capsula de vidrio tenue
// dentro de la barra de titulo. La ventana no tiene la barra de Windows (main/index.ts).
function BotonesVentana(): React.JSX.Element {
  const [maximizada, setMaximizada] = useState(false)

  useEffect(() => {
    window.api
      .ventanaMaximizada()
      .then(setMaximizada)
      .catch(() => {})
    return window.api.alCambiarVentana(setMaximizada)
  }, [])

  // Trazos finos de 10 x 10, con puntas redondeadas
  const trazo = {
    stroke: 'currentColor',
    strokeWidth: 1.2,
    strokeLinecap: 'round' as const,
    fill: 'none'
  }

  return (
    <div className="botones-ventana">
      <button
        type="button"
        aria-label="Minimizar"
        onClick={() => window.api.botonVentana('minimizar')}
      >
        <svg width="10" height="10" viewBox="0 0 10 10">
          <path d="M0 5.5h10" {...trazo} />
        </svg>
      </button>

      <button
        type="button"
        aria-label={maximizada ? 'Restaurar' : 'Maximizar'}
        onClick={() => window.api.botonVentana('maximizar')}
      >
        <svg width="10" height="10" viewBox="0 0 10 10">
          {maximizada ? (
            <>
              <rect x="0.5" y="2.5" width="7" height="7" rx="1" {...trazo} />
              <path d="M2.5 2.5V1.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1" {...trazo} />
            </>
          ) : (
            <rect x="0.5" y="0.5" width="9" height="9" rx="1.5" {...trazo} />
          )}
        </svg>
      </button>

      <button
        type="button"
        aria-label="Cerrar"
        className="cerrar"
        onClick={() => window.api.botonVentana('cerrar')}
      >
        <svg width="10" height="10" viewBox="0 0 10 10">
          <path d="M0.5 0.5l9 9M9.5 0.5l-9 9" {...trazo} />
        </svg>
      </button>
    </div>
  )
}

export default BotonesVentana
