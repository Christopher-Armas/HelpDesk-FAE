import { useCallback, useState } from 'react'
import { Card, Form, Input } from 'antd'
import CampoCedula from '../../components/CampoCedula'
import type { Persona } from '../../../../shared/tipos'

function NuevoTicket(): React.JSX.Element {
  const [persona, setPersona] = useState<Persona | null>(null)
  // useCallback evita que CampoCedula vuelva a buscar en cada render
  const alCambiarPersona = useCallback((p: Persona | null) => setPersona(p), [])

  return (
    <Card title="Nuevo ticket" style={{ maxWidth: 640, margin: '0 auto' }}>
      <Form layout="vertical">
        <Form.Item label="Cédula del solicitante">
          <CampoCedula onPersona={alCambiarPersona} />
        </Form.Item>
        {/* Datos del escalafón: se llenan solos y no se pueden editar */}
        <Form.Item label="Nombres">
          <Input value={persona?.nombres ?? ''} readOnly disabled={!persona} />
        </Form.Item>
        <Form.Item label="Grado">
          <Input value={persona?.grado ?? ''} readOnly disabled={!persona} />
        </Form.Item>
        <Form.Item label="Reparto">
          <Input value={persona?.reparto ?? ''} readOnly disabled={!persona} />
        </Form.Item>
      </Form>
    </Card>
  )
}

export default NuevoTicket
