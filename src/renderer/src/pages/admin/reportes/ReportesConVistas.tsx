import { useState } from 'react'
import { Segmented } from 'antd'
import Reportes from '../Reportes'

type Vista = 'personalizado' | 'mensual' | 'trimestral'

// Reportes personalizados con los reportes por mes y por trimestre al lado (2026-11-02): desde la
// migración 029 "Incidencias del mes" y "Esperando pieza" del menú son las etapas de un ticket sin
// solución, y estos reportes se quedan aquí.
function ReportesConVistas(): React.JSX.Element {
  const [vista, setVista] = useState<Vista>('personalizado')
  return (
    <>
      <Segmented<Vista>
        value={vista}
        onChange={setVista}
        style={{ marginBottom: 16 }}
        options={[
          { label: 'Personalizado', value: 'personalizado' },
          { label: 'Por mes', value: 'mensual' },
          { label: 'Por trimestre', value: 'trimestral' }
        ]}
      />
      <Reportes key={vista} vista={vista} />
    </>
  )
}

export default ReportesConVistas
