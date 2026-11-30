import { Select, Space, Typography } from 'antd'
import { TODOS } from '../utils/repartoVista'

// Selector "Tickets de:" y titulo de cada grupo de la vista por reparto (utils/repartoVista.ts)

// Titulo de cada grupo cuando se ven todos los repartos
export function TituloGrupo({
  sigla,
  cantidad
}: {
  sigla: string | null
  cantidad: number
}): React.ReactNode {
  if (sigla === null) return null
  return (
    <Typography.Title level={5} style={{ margin: '4px 0 8px' }}>
      {sigla} ({cantidad})
    </Typography.Title>
  )
}

// "Tickets de:" con el reparto de esta PC, los repartos que aparecen en la lista y "todos"
function SelectorReparto({
  valor,
  cambiar,
  siglaPc,
  siglas
}: {
  valor: string | null
  cambiar: (v: string) => void
  siglaPc: string | null
  // Los repartos de los tickets que hay en la pantalla
  siglas: string[]
}): React.JSX.Element {
  const otras = [...new Set(siglas)].filter((x) => x !== siglaPc).sort()
  return (
    <Space wrap style={{ marginBottom: 12 }}>
      <Typography.Text strong>Tickets de:</Typography.Text>
      <Select
        value={valor}
        onChange={cambiar}
        style={{ minWidth: 240 }}
        options={[
          ...(siglaPc ? [{ value: siglaPc, label: `${siglaPc} (esta PC)` }] : []),
          ...otras.map((x) => ({ value: x, label: x })),
          { value: TODOS, label: 'Todos los repartos (agrupados)' }
        ]}
      />
    </Space>
  )
}

export default SelectorReparto
