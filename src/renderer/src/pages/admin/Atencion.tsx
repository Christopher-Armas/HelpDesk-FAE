import { Typography } from 'antd'

// Semana 3: lista de pendientes y detalle del ticket (falla, observaciones, solución, técnico)
function Atencion(): React.JSX.Element {
  return (
    <>
      <Typography.Title level={3}>Incidencias</Typography.Title>
      <Typography.Paragraph type="secondary">
        Aquí el técnico verá los tickets pendientes y registrará la solución.
      </Typography.Paragraph>
    </>
  )
}

export default Atencion
