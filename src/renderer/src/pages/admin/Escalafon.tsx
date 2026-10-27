import { Card, Typography } from 'antd'

// Actualizar el escalafón con un Excel nuevo (sección "Actualizar la base").
// Reglas acordadas el 2026-10-16 (bitácora, "Personas externas y actualización del escalafón"):
// resumen antes de aplicar, nunca se borra a nadie, todo o nada, y cada carga queda registrada.
// Pendiente: revisar el formato del Excel nuevo (trae muchos más campos que el del 22-dic-2025).
function Escalafon(): React.JSX.Element {
  return (
    <Card title="Actualizar escalafón">
      <Typography.Paragraph type="secondary">
        Aquí se cargará el Excel nuevo del escalafón: primero se verá un resumen de los cambios y
        solo se aplicará si se confirma.
      </Typography.Paragraph>
    </Card>
  )
}

export default Escalafon
