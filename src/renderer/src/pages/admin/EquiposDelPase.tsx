import { useCallback } from 'react'
import { Segmented, Space, Tag, Typography } from 'antd'
import type { EleccionEquipo } from '../../../../shared/pases'
import { nombreDeEquipo } from '../../../../shared/inventario'
import type { Equipo, Persona } from '../../../../shared/tipos'
import CampoCedula from '../../components/CampoCedula'

function QuienRecibe({
  id,
  cambiar
}: {
  id: number
  cambiar: (id: number, e: EleccionEquipo) => void
}): React.JSX.Element {
  // CampoCedula vuelve a buscar si la funcion cambia
  const alElegir = useCallback(
    (p: Persona | null): void => cambiar(id, { accion: 'entregar', cedula: p?.cedula ?? null }),
    [id, cambiar]
  )
  return <CampoCedula onPersona={alElegir} soloVigentes enfocar={false} />
}

// Que pasa con cada equipo de la persona que sale con el pase
function EquiposDelPase({
  equipos,
  elegido,
  cambiar
}: {
  equipos: Equipo[]
  elegido: Record<number, EleccionEquipo | undefined>
  // Debe conservarse entre dibujos (useCallback)
  cambiar: (id: number, e: EleccionEquipo) => void
}): React.JSX.Element {
  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      {equipos.map((e) => (
        <div key={e.id}>
          <Space wrap style={{ marginBottom: 6 }}>
            <Typography.Text strong>{nombreDeEquipo(e)}</Typography.Text>
            <span>{[e.nombre, e.marca, e.modelo].filter(Boolean).join(' · ')}</span>
            {e.propiedad === 'PERSONAL' && <Tag>Personal</Tag>}
            {e.enReparacion && <Tag color="gold">En reparación</Tag>}
          </Space>
          <div>
            <Segmented<EleccionEquipo['accion']>
              aria-label={`Qué pasa con ${e.codigoTic}`}
              value={elegido[e.id]?.accion ?? 'queda'}
              // En reparacion no cambia de custodio: primero se marca como reparado
              disabled={e.enReparacion}
              onChange={(accion) => cambiar(e.id, { accion, cedula: null })}
              options={[
                { value: 'queda', label: 'Se queda por ahora' },
                { value: 'entregar', label: 'Entregar a otra persona' },
                { value: 'bodega', label: 'Enviar a la bodega' }
              ]}
            />
          </div>
          {elegido[e.id]?.accion === 'entregar' && (
            <div style={{ marginTop: 8 }}>
              <QuienRecibe id={e.id} cambiar={cambiar} />
            </div>
          )}
        </div>
      ))}
    </Space>
  )
}

export default EquiposDelPase
