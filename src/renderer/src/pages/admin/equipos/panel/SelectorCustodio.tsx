import { useCallback, useEffect, useState } from 'react'
import { Button, Alert, Input, Segmented, Select, Space } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import type { CustodioNuevo, ItemEscalafon, Persona } from '../../../../../../shared/tipos'
import CampoCedula from '../../../../components/CampoCedula'
import { limpiarError } from '../../../../utils/formato'

// El custodio de un equipo (panel de equipos, 041): una persona del escalafon, una persona escrita
// a mano (no hace falta que este en el escalafon) o un lugar, como BODEGA TICS o una sala.
type Modo = 'escalafon' | 'mano' | 'lugar'

function SelectorCustodio({
  onCambio,
  onPersona,
  inicial
}: {
  // Cedula con la que empieza el buscador (se busca sola)
  inicial?: string
  // null mientras falte algo
  onCambio: (custodio: CustodioNuevo | null) => void
  // La persona del escalafon elegida, para llenar su reparto y su directoria en la ficha
  onPersona?: (persona: Persona | null) => void
}): React.JSX.Element {
  const [modo, setModo] = useState<Modo>('escalafon')
  const [nombre, setNombre] = useState('')
  const [lugares, setLugares] = useState<ItemEscalafon[]>([])
  const [lugarId, setLugarId] = useState<number | null>(null)
  const [lugarNuevo, setLugarNuevo] = useState('')
  const [error, setError] = useState('')

  const alElegirPersona = useCallback(
    (p: Persona | null): void => {
      onPersona?.(p)
      onCambio(p ? { cedula: p.cedula } : null)
    },
    [onPersona, onCambio]
  )

  useEffect(() => {
    window.api
      .listarUbicaciones()
      .then(setLugares)
      .catch((err) => setError(limpiarError(err)))
  }, [])

  function cambiarModo(m: Modo): void {
    setModo(m)
    setError('')
    onPersona?.(null)
    if (m === 'mano') onCambio(nombre.trim() ? { nombre: nombre.trim() } : null)
    else if (m === 'lugar') onCambio(lugarId ? { ubicacionId: lugarId } : null)
    else onCambio(null)
  }

  async function agregarLugar(): Promise<void> {
    setError('')
    try {
      const id = await window.api.agregarUbicacion(lugarNuevo)
      setLugares(await window.api.listarUbicaciones())
      setLugarId(id)
      setLugarNuevo('')
      onCambio({ ubicacionId: id })
    } catch (err) {
      setError(limpiarError(err))
    }
  }

  return (
    <Space orientation="vertical" style={{ width: '100%' }}>
      <Segmented<Modo>
        value={modo}
        onChange={cambiarModo}
        options={[
          { value: 'escalafon', label: 'Persona del escalafón' },
          { value: 'mano', label: 'Persona que no está en el escalafón' },
          { value: 'lugar', label: 'Lugar' }
        ]}
      />

      {modo === 'escalafon' && <CampoCedula inicial={inicial} onPersona={alElegirPersona} />}
      {modo === 'mano' && (
        <Input
          placeholder="Grado y nombres, por ejemplo SGOS. PEREZ LOPEZ JUAN"
          maxLength={150}
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value)
            onCambio(e.target.value.trim() ? { nombre: e.target.value.trim() } : null)
          }}
        />
      )}
      {modo === 'lugar' && (
        <Space wrap>
          <Select
            showSearch
            placeholder="Elija el lugar"
            style={{ width: 260 }}
            optionFilterProp="label"
            value={lugarId ?? undefined}
            onChange={(v: number) => {
              setLugarId(v)
              onCambio({ ubicacionId: v })
            }}
            options={lugares.map((l) => ({ value: l.id, label: l.nombre }))}
          />

          <Input
            placeholder="O escriba un lugar nuevo"
            maxLength={80}
            style={{ width: 220 }}
            value={lugarNuevo}
            onChange={(e) => setLugarNuevo(e.target.value)}
            onPressEnter={() => lugarNuevo.trim() && agregarLugar()}
          />

          <Button icon={<PlusOutlined />} disabled={!lugarNuevo.trim()} onClick={agregarLugar}>
            Agregar lugar
          </Button>
        </Space>
      )}
      {error && <Alert type="error" showIcon title={error} />}
    </Space>
  )
}

export default SelectorCustodio
