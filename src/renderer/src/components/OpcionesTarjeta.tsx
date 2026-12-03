import { CheckOutlined } from '@ant-design/icons'
import { Tooltip } from 'antd'
import './OpcionesTarjeta.css'

// Opciones como tarjetas (2026-12-01, pedido de Christopher: "mas intuitivo, sin verse viejo").
// Todas las opciones a la vista, con icono, titulo y una linea de explicacion. Se elige con un clic
// en toda la tarjeta (sin circulito); la elegida queda en azul con una marca en la esquina.
// Funciona con teclado: Tab llega a cada tarjeta y Enter o Espacio la elige.
export interface OpcionTarjeta<T extends string | number | boolean> {
  valor: T
  titulo: string
  detalle?: string
  icono: React.ReactNode
  // Explicacion al pasar el mouse (por ejemplo, que entra en una categoria)
  ayuda?: React.ReactNode
}

function OpcionesTarjeta<T extends string | number | boolean>({
  opciones,
  valor,
  onChange,
  disabled = false,
  etiqueta,
  columnas = 'auto'
}: {
  opciones: OpcionTarjeta<T>[]
  valor: T | undefined
  onChange: (valor: T) => void
  disabled?: boolean
  // Para lectores de pantalla
  etiqueta: string
  // 'auto' se acomoda al ancho; 2 fija dos columnas
  columnas?: 'auto' | 2
}): React.JSX.Element {
  return (
    <div
      className={`opciones-tarjeta${columnas === 2 ? ' dos-columnas' : ''}`}
      role="radiogroup"
      aria-label={etiqueta}
    >
      {opciones.map((o) => {
        const elegida = o.valor === valor
        const tarjeta = (
          <button
            key={String(o.valor)}
            type="button"
            role="radio"
            aria-checked={elegida}
            disabled={disabled}
            className={`opcion-tarjeta${elegida ? ' elegida' : ''}`}
            onClick={() => onChange(o.valor)}
          >
            <span className="opcion-tarjeta-icono">{o.icono}</span>
            <span className="opcion-tarjeta-textos">
              <span className="opcion-tarjeta-titulo">{o.titulo}</span>
              {o.detalle && <span className="opcion-tarjeta-detalle">{o.detalle}</span>}
            </span>
            <span className="opcion-tarjeta-marca" aria-hidden>
              <CheckOutlined />
            </span>
          </button>
        )
        return o.ayuda ? (
          <Tooltip key={String(o.valor)} title={o.ayuda} mouseEnterDelay={0.3}>
            {tarjeta}
          </Tooltip>
        ) : (
          tarjeta
        )
      })}
    </div>
  )
}

export default OpcionesTarjeta
