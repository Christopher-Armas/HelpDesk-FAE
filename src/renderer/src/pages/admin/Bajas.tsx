import { Typography } from 'antd'

// Semana 4: anular un ticket con motivo (estado ANULADO; nunca se borra de la base)
function Bajas(): React.JSX.Element {
  return (
    <>
      <Typography.Title level={3}>Baja de tickets</Typography.Title>
      <Typography.Paragraph type="secondary">
        Aquí se anulará un ticket indicando el motivo. El ticket no se borra: queda como ANULADO.
      </Typography.Paragraph>
    </>
  )
}

export default Bajas
