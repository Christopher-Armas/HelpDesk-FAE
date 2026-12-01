import { Form, type FormItemProps } from 'antd'
import EtiquetaConAyuda from './EtiquetaConAyuda'

// Conserva los hijos directos de Form.Item para mantener registro, reglas y enlace del valor.
export default function CampoConAyuda({
  ayuda,
  label,
  ...props
}: FormItemProps & { ayuda: React.ReactNode }): React.JSX.Element {
  return <Form.Item {...props} label={<EtiquetaConAyuda ayuda={ayuda}>{label}</EtiquetaConAyuda>} />
}
