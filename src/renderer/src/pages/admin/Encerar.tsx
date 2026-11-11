import { Alert, Card } from 'antd'

// Encerar (pedido del ingeniero, 2026-11-11): cada año se saca un respaldo, se guarda y los
// registros quedan en cero. Por ahora solo está la opción en el menú; cómo hacerlo se decide con el
// ingeniero y Christopher antes de programarlo (ver la bitácora). No cambia nada en la base.
function Encerar(): React.JSX.Element {
  return (
    <Card title="Encerar">
      <Alert
        type="info"
        showIcon
        message="Esta opción todavía no está lista."
        description="Aquí se va a sacar el respaldo del año y dejar los registros en cero. Falta decidir con el ingeniero cómo se hace."
      />
    </Card>
  )
}

export default Encerar
