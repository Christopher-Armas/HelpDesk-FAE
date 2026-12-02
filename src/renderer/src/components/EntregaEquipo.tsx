import { useEffect, useState } from 'react'
import { TeamOutlined, UserOutlined } from '@ant-design/icons'
import OpcionesTarjeta from './OpcionesTarjeta'
import CampoPersonaEquipo, { type PersonaEquipo } from './CampoPersonaEquipo'

// Quien entrega el equipo en Altas (2026-12-01, pedido de Christopher). Casi siempre es el mismo
// solicitante: viene elegido solo. Si lo trae otra persona, se elige "Otra persona" y se despliega
// el buscador (cedula o nombre; si no consta en el escalafon, se escribe el nombre). Queda
// constancia en el ticket de quien lo entrego.
function EntregaEquipo({
  solicitante,
  onChange
}: {
  solicitante: PersonaEquipo
  // Tiene que ser una funcion estable (por ejemplo, el set de un useState)
  onChange: (persona: PersonaEquipo | null) => void
}): React.JSX.Element {
  const [otra, setOtra] = useState(false)
  const { cedula, nombre } = solicitante

  // El mismo solicitante: se avisa enseguida; con otra persona, la avisa CampoPersonaEquipo
  useEffect(() => {
    if (!otra) onChange({ cedula, nombre })
  }, [otra, cedula, nombre, onChange])

  return (
    <>
      <OpcionesTarjeta
        etiqueta="¿Quién entrega el equipo?"
        columnas={2}
        valor={otra}
        onChange={(v) => {
          if (v) onChange(null)
          setOtra(v)
        }}
        opciones={[
          {
            valor: false,
            titulo: 'El mismo solicitante',
            detalle: `${solicitante.nombre} · C.I. ${solicitante.cedula}`,
            icono: <UserOutlined />
          },
          {
            valor: true,
            titulo: 'Otra persona',
            detalle: 'Búsquela y quedará constancia en el ticket',
            icono: <TeamOutlined />
          }
        ]}
      />
      {otra && (
        <div className="entrega-otra-persona">
          <CampoPersonaEquipo onChange={onChange} />
        </div>
      )}
    </>
  )
}

export default EntregaEquipo
