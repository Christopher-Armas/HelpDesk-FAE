import { useEffect, useState } from 'react'
import { Select, Tag } from 'antd'
import { ApartmentOutlined } from '@ant-design/icons'
import type { ParqueDeReparto } from '../../../shared/tipos'

// Reparto de las pantallas de equipos (2026-12-10, pedido de Christopher): grande, arriba a la
// izquierda y con su etiqueta, para ver el parque de un reparto o el de todos. La lista dice cuantos
// equipos en uso tiene cada reparto y separa los que tienen su parque cargado de los vacios; arriba
// va "Todos los repartos" con el total. Lo usan Control de equipos, Parque informatico, Rastreo,
// Consulta de equipos y Equipos sin responsable.

// Valor de "Todos los repartos" en la lista (los repartos empiezan en 1)
const TODOS = 0

export default function FiltroReparto({
  valor,
  alCambiar,
  detalle
}: {
  // null o undefined: todos los repartos
  valor: number | null | undefined
  alCambiar: (valor: number | null) => void
  // Un texto al lado, por ejemplo cuantos equipos se ven
  detalle?: React.ReactNode
}): React.JSX.Element {
  const [parque, setParque] = useState<ParqueDeReparto[]>([])

  useEffect(() => {
    let vigente = true
    window.api
      .parqueDeRepartos()
      .then((l) => vigente && setParque(l))
      .catch(() => vigente && setParque([]))
    return () => {
      vigente = false
    }
  }, [])

  const cargados = parque.filter((r) => r.equipos > 0)
  const vacios = parque.filter((r) => r.equipos === 0)
  const total = cargados.reduce((s, r) => s + r.equipos, 0)
  const opciones = [
    { value: TODOS, label: `Todos los repartos · ${total} equipos` },
    {
      label: `Con parque cargado (${cargados.length})`,
      options: cargados.map((r) => ({ value: r.id, label: `${r.nombre} · ${r.equipos} equipos` }))
    },
    {
      label: `Sin parque, vacíos (${vacios.length})`,
      options: vacios.map((r) => ({ value: r.id, label: `${r.nombre} · vacío` }))
    }
  ]

  return (
    <div className="filtro-reparto">
      <span className="filtro-reparto-etiqueta">
        <ApartmentOutlined aria-hidden="true" /> Reparto
      </span>
      <Select<number>
        size="large"
        aria-label="Reparto de los equipos"
        showSearch
        optionFilterProp="label"
        className="filtro-reparto-lista"
        value={valor ?? TODOS}
        options={opciones}
        onChange={(v) => alCambiar(v === TODOS ? null : v)}
      />
      {parque.length > 0 && (
        <span>
          <Tag color="green">{`${cargados.length} con parque`}</Tag>
          <Tag>{`${vacios.length} vacíos`}</Tag>
        </span>
      )}
      {detalle && <span className="filtro-reparto-detalle">{detalle}</span>}
    </div>
  )
}
