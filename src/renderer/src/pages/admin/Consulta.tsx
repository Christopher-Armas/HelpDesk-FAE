import { Typography } from 'antd'

// Semana 5: búsqueda por número, cédula, usuario, fechas y estado
function Consulta(): React.JSX.Element {
  return (
    <>
      <Typography.Title level={3}>Consulta de tickets</Typography.Title>
      <Typography.Paragraph type="secondary">
        Aquí se buscarán tickets con filtros.
      </Typography.Paragraph>
    </>
  )
}

export default Consulta
