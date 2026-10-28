import { useEffect, useState } from 'react'
import { Select } from 'antd'
import type { Tecnico } from '../../../shared/tipos'

// Valor especial de la opción "+ Agregar … como técnico nuevo"
const NUEVO = -1

// Igual que en la base (migración 004): MAYÚSCULAS y sin espacios de más
const normalizar = (texto: string): string => texto.trim().replace(/\s+/g, ' ').toUpperCase()

interface Props {
  value?: number
  onChange?: (tecnicoId: number) => void
  alError: (mensaje: string) => void
  // Por ejemplo, el ancho cuando no está dentro de un Form.Item
  style?: React.CSSProperties
}

// Técnico: se escribe para buscar; si no existe, se agrega ahí mismo y queda para la próxima vez.
function SelectorTecnico({ value, onChange, alError, style }: Props): React.JSX.Element {
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [agregando, setAgregando] = useState(false)

  useEffect(() => {
    window.api
      .listarTecnicos()
      .then(setTecnicos)
      .catch(() => setTecnicos([]))
  }, [])

  const nombreNuevo = normalizar(busqueda)
  const yaExiste = tecnicos.some((t) => t.nombres === nombreNuevo)
  const opciones = [
    ...tecnicos.map((t) => ({ value: t.id, label: t.nombres })),
    ...(nombreNuevo.length >= 3 && !yaExiste
      ? [{ value: NUEVO, label: `+ Agregar "${nombreNuevo}" como técnico nuevo` }]
      : [])
  ]

  async function elegir(id: number): Promise<void> {
    if (id !== NUEVO) {
      onChange?.(id)
      return
    }
    setAgregando(true)
    try {
      const nuevoId = await window.api.agregarTecnico(nombreNuevo)
      setTecnicos(await window.api.listarTecnicos())
      setBusqueda('')
      onChange?.(nuevoId)
    } catch (err) {
      alError(err instanceof Error ? err.message : String(err))
    } finally {
      setAgregando(false)
    }
  }

  return (
    <Select
      showSearch
      value={value}
      searchValue={busqueda}
      onSearch={setBusqueda}
      onChange={elegir}
      optionFilterProp="label"
      loading={agregando}
      placeholder="Escriba el nombre del técnico"
      notFoundContent="Escriba al menos 3 letras para agregarlo"
      options={opciones}
      style={style}
    />
  )
}

export default SelectorTecnico
