import { Typography } from 'antd'

// Pendiente: buscar un ticket por número y corregir sus datos (teléfono, descripción)
function Modificacion(): React.JSX.Element {
  return (
    <>
      <Typography.Title level={3}>Modificación de tickets</Typography.Title>
      <Typography.Paragraph type="secondary">
        Aquí se buscará un ticket por su número para corregir sus datos.
      </Typography.Paragraph>
    </>
  )
}

export default Modificacion
