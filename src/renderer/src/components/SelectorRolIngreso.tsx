import { Segmented } from 'antd'
import type { IngresoAutomatico } from '../../../shared/inicioAutomatico'

type Rol = IngresoAutomatico['rol']

export default function SelectorRolIngreso({
  value,
  onChange,
  disabled
}: {
  value: Rol
  onChange: (value: Rol) => void
  disabled?: boolean
}): React.JSX.Element {
  return (
    <Segmented<Rol>
      className="login-roles"
      aria-label="Tipo de cuenta"
      block
      size="large"
      value={value}
      onChange={onChange}
      disabled={disabled}
      options={[
        { value: 'usuario', label: 'Usuario' },
        { value: 'tecnico', label: 'Técnico' },
        { value: 'admin', label: 'Administrador' }
      ]}
    />
  )
}
