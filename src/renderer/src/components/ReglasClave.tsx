import { Typography } from 'antd'
import { CheckCircleFilled, CloseCircleOutlined } from '@ant-design/icons'
import { reglasClave } from '../../../shared/claves'

// Lista de las reglas de clave segura (migración 032), con un visto verde en las que ya se cumplen.
// La base las vuelve a revisar al guardar.
function ReglasClave({ clave }: { clave: string }): React.JSX.Element {
  return (
    <div style={{ margin: '4px 0 12px' }}>
      {reglasClave(clave).map((r) => (
        <Typography.Text
          key={r.texto}
          type={r.cumple ? 'success' : 'secondary'}
          style={{ display: 'block', fontSize: 13 }}
        >
          {r.cumple ? <CheckCircleFilled /> : <CloseCircleOutlined />} {r.texto}
        </Typography.Text>
      ))}
    </div>
  )
}

export default ReglasClave
