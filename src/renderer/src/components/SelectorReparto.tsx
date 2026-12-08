import { Alert, Select, Space, Tag, Typography } from 'antd'
import { EnvironmentOutlined } from '@ant-design/icons'
import { ordenarSiglas, SIN_REPARTO, TODOS, useRepartoVista } from '../utils/repartoVista'

// Franja "Trabajando en:" con el selector de reparto, y titulo de cada grupo de la vista por
// reparto (utils/repartoVista.ts). Desde el 2026-12-03 (074) cada cuenta tiene su reparto de
// trabajo: el tecnico solo ve el suyo (sin selector); los administradores pueden ver todos.

// Titulo de cada grupo cuando se ven todos los repartos; el propio va marcado
export function TituloGrupo({
  sigla,
  cantidad
}: {
  sigla: string | null
  cantidad: number
}): React.ReactNode {
  const { propio } = useRepartoVista()
  if (sigla === null) return null
  return (
    <Typography.Title level={5} style={{ margin: '4px 0 8px' }}>
      {sigla} ({cantidad}){' '}
      {sigla === propio && (
        <Tag color="blue" style={{ verticalAlign: 'middle' }}>
          Su reparto
        </Tag>
      )}
    </Typography.Title>
  )
}

function SelectorReparto({
  siglas
}: {
  // Props de antes: la vista sale de la sesion (useRepartoVista)
  valor?: string
  cambiar?: (v: string) => void
  // Los repartos de los tickets que hay en la pantalla
  siglas: string[]
}): React.JSX.Element {
  const { valor, cambiar, propio, bloqueado } = useRepartoVista()

  if (bloqueado) {
    return valor === SIN_REPARTO ? (
      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: 12 }}
        title="Su cuenta no tiene reparto de trabajo. Pida al administrador maestro que se lo asigne en Usuarios y claves."
      />
    ) : (
      <div className="franja-reparto">
        <EnvironmentOutlined /> Trabajando en: <b>{valor}</b>
        <span className="franja-reparto-nota">Solo se ven los tickets de su reparto</span>
      </div>
    )
  }

  // El elegido y el propio se muestran aunque ya no tengan tickets en la lista
  const otras = ordenarSiglas(
    [...siglas, ...(valor !== TODOS ? [valor] : []), ...(propio ? [propio] : [])],
    propio
  )
  return (
    <div className="franja-reparto">
      <Space wrap>
        {propio && (
          <span>
            <EnvironmentOutlined /> Trabajando en: <b>{propio}</b>
          </span>
        )}
        <Typography.Text strong>Ver:</Typography.Text>
        <Select
          value={valor}
          onChange={cambiar}
          style={{ minWidth: 240 }}
          aria-label="Reparto que se ve"
          options={[
            ...otras.map((x) => ({ value: x, label: x === propio ? `${x} (su reparto)` : x })),
            { value: TODOS, label: 'Todos los repartos' }
          ]}
        />
      </Space>
    </div>
  )
}

export default SelectorReparto
