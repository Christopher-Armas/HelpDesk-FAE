import { memo } from 'react'
import './GraficoPastel.css'

interface Porcion {
  nombre: string
  valor: number
  color: string
}

const porcentaje = (valor: number, total: number): string =>
  `${Math.round((valor / total) * 1000) / 10}%`

function colorTexto(color: string): string {
  const canales = [1, 3, 5].map((i) => {
    const canal = parseInt(color.slice(i, i + 2), 16) / 255
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4
  })
  const luminancia = canales[0] * 0.2126 + canales[1] * 0.7152 + canales[2] * 0.0722
  return luminancia > 0.179 ? '#000000' : '#ffffff'
}

const punto = (angulo: number, altura: number, radio = 1): string =>
  `${170 + 135 * radio * Math.cos(angulo)},${148 - altura + 70 * radio * Math.sin(angulo)}`

function arco(inicio: number, fin: number, altura: number): string[] {
  const pasos = Math.max(1, Math.ceil((fin - inicio) / (Math.PI / 36)))
  return Array.from({ length: pasos + 1 }, (_, i) =>
    punto(inicio + ((fin - inicio) * i) / pasos, altura)
  )
}

function GraficoPastel({
  titulo,
  porciones
}: {
  titulo: string
  porciones: Porcion[]
}): React.JSX.Element {
  const total = porciones.reduce((suma, p) => suma + p.valor, 0)
  const mayor = Math.max(...porciones.map((p) => p.valor), 1)
  const limites = porciones.reduce<number[]>(
    (angulos, p) => [...angulos, angulos[angulos.length - 1] + (p.valor / total) * Math.PI * 2],
    [-Math.PI]
  )
  const sectores = porciones
    .map((p, indice) => {
      const inicio = limites[indice]
      const fin = limites[indice + 1]
      const altura = 18 + (p.valor / mayor) * 30
      const medio = (inicio + fin) / 2
      const paredes: string[] = []
      for (let vuelta = -1; vuelta <= 1; vuelta++) {
        const desde = Math.max(inicio, vuelta * 2 * Math.PI)
        const hasta = Math.min(fin, vuelta * 2 * Math.PI + Math.PI)
        if (hasta > desde) {
          paredes.push(
            `M ${arco(desde, hasta, altura).join(' L ')} L ${arco(desde, hasta, 0).reverse().join(' L ')} Z`
          )
        }
      }
      return { ...p, inicio, fin, altura, medio, paredes }
    })
    .sort((a, b) => Math.sin(a.medio) - Math.sin(b.medio))

  return (
    <div className="grafico-pastel">
      <svg viewBox="0 0 340 250" role="group" aria-label={titulo}>
        {sectores.map((p) => {
          const detalle = `${p.nombre}: ${p.valor} ${p.valor === 1 ? 'ticket' : 'tickets'} (${porcentaje(p.valor, total)})`
          const cara = `M 170,${148 - p.altura} L ${arco(p.inicio, p.fin, p.altura).join(' L ')} Z`
          return (
            <g
              key={p.nombre}
              tabIndex={0}
              role="img"
              aria-label={detalle}
              className="pastel-porcion"
            >
              <title>{detalle}</title>
              {[p.inicio, p.fin].map((a, i) => (
                <path
                  key={i}
                  d={`M 170,${148 - p.altura} L ${punto(a, p.altura)} L ${punto(a, 0)} L 170,148 Z`}
                  fill={`color-mix(in srgb, ${p.color} 80%, black)`}
                />
              ))}
              {p.paredes.map((d, i) => (
                <path key={i} d={d} fill={`color-mix(in srgb, ${p.color} 86%, black)`} />
              ))}
              <path
                className="pastel-cara"
                d={cara}
                fill={p.color}
                stroke="#ffffff"
                strokeWidth="0.8"
                strokeLinejoin="round"
              />
            </g>
          )
        })}
        {sectores
          .filter((p) => p.valor / total >= 0.06)
          .map((p) => {
            const radio = p.valor / total < 0.25 ? 0.78 : 0.6
            return (
              <text
                key={p.nombre}
                className="pastel-porcentaje"
                aria-hidden="true"
                x={170 + 135 * radio * Math.cos(p.medio)}
                y={148 - p.altura + 70 * radio * Math.sin(p.medio)}
                textAnchor="middle"
                dominantBaseline="central"
                fill={colorTexto(p.color)}
                fontSize="17"
                fontWeight="600"
              >
                {porcentaje(p.valor, total)}
              </text>
            )
          })}
      </svg>
      <ul className="pastel-leyenda">
        {porciones.map((p) => (
          <li key={p.nombre} title={`${p.valor} ${p.valor === 1 ? 'ticket' : 'tickets'}`}>
            <span style={{ background: p.color }} aria-hidden="true" />
            {p.nombre}: {porcentaje(p.valor, total)}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default memo(GraficoPastel)
