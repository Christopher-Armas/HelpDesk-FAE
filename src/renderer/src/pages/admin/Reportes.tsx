import { Card, Typography } from 'antd'

// Reportes personalizados (sección "Consulta de incidencias"): se eligen filtros y se saca el
// resultado en Excel (ExcelJS) o PDF. Se hace después de "Actualizar escalafón".
function Reportes(): React.JSX.Element {
  return (
    <Card title="Reportes personalizados">
      <Typography.Paragraph type="secondary">
        Aquí se armarán los reportes con filtros (fechas, estado, categoría, reparto, directoría,
        sección y técnico) y se sacarán en Excel o PDF.
      </Typography.Paragraph>
    </Card>
  )
}

export default Reportes
