import { Typography } from 'antd'

// Semana 4: el técnico atiende los tickets (tomar, en espera, solucionar con categoría, reabrir,
// equipo devuelto). En el menú y en el título: "Atención de incidencias".
function Atencion(): React.JSX.Element {
  return (
    <>
      <Typography.Title level={3}>Atención de incidencias</Typography.Title>
      <Typography.Paragraph type="secondary">
        Aquí el técnico verá los tickets pendientes y registrará la solución.
      </Typography.Paragraph>
    </>
  )
}

export default Atencion
