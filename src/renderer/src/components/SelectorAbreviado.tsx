import AyudaControl from './AyudaControl'
import { useState } from 'react'
import { Button, App, Select, Space } from 'antd'
import type { ItemEscalafon } from '../../../shared/tipos'
import { parecidos } from '../../../shared/parecido'

// Valor especial de la opcion "+ Agregar …"
const NUEVO = -1
// Valor especial de la opcion "Ninguna": deja el campo vacio (2026-12-02, pedido de Christopher:
// si se eligio mal o se quiere dejar vacio otra vez)
const NINGUNA = -2

// Igual que en la base (migracion 015): MAYUSCULAS, un solo espacio entre palabras
const normalizar = (texto: string): string => texto.trim().replace(/\s+/g, ' ').toUpperCase()
// Abreviado: solo letras (con tildes y N), sin numeros, de 2 a 10 caracteres (migracion 016)
const MAXIMO = 10
// Ejemplo que se muestra en la lista vacia
const EJEMPLO: Record<string, string> = {
  directoría: 'DIGTIC',
  sección: 'SOPORTE',
  subsección: 'MESA AYUDA'
}
const valido = (texto: string): boolean =>
  /^[A-ZÁÉÍÓÚÜÑ]{2,}( [A-ZÁÉÍÓÚÜÑ]+)*$/.test(texto) && texto.length <= MAXIMO

interface Props {
  value: number | null
  opciones: ItemEscalafon[]
  onChange: (id: number | null) => void
  // Agrega el nombre en la base y devuelve su id
  onAgregar: (nombre: string) => Promise<number>
  // "directoria" o "seccion", para los textos
  que: string
  // Si se ofrece "+ Agregar" cuando no existe
  puedeAgregar: boolean
  disabled?: boolean
  alError: (mensaje: string) => void
}

// Directoria o seccion: se elige de la lista (lista inicial de la migracion 024); se escribe para
// buscar. Si no existe, se agrega ahi mismo (desde 2026-12-02 cualquier rol, tambien el portal) (abreviado, solo MAYUSCULAS, sin
// numeros y maximo 10 caracteres) y queda para la proxima vez. Si se parece a uno
// que ya existe (VAMAS y BAMAS), pregunta "¿Quiso decir…?" antes de crearlo (shared/parecido.ts).
function SelectorAbreviado({
  value,
  opciones,
  onChange,
  onAgregar,
  que,
  puedeAgregar,
  disabled,
  alError
}: Props): React.JSX.Element {
  const { modal } = App.useApp()
  const [busqueda, setBusqueda] = useState('')
  const [agregando, setAgregando] = useState(false)

  const nombreNuevo = normalizar(busqueda)
  const yaExiste = opciones.some((o) => o.nombre === nombreNuevo)
  const lista = [
    // Solo si ya hay una elegida y no se esta buscando
    ...(value !== null && !busqueda ? [{ value: NINGUNA, label: 'Ninguna' }] : []),
    ...opciones.map((o) => ({ value: o.id, label: o.nombre })),
    ...(puedeAgregar && valido(nombreNuevo) && !yaExiste
      ? [{ value: NUEVO, label: `+ Agregar "${nombreNuevo}" como ${que} nueva` }]
      : [])
  ]

  async function agregar(nombre: string): Promise<void> {
    setAgregando(true)
    try {
      const nuevoId = await onAgregar(nombre)
      setBusqueda('')
      onChange(nuevoId)
    } catch (err) {
      alError(err instanceof Error ? err.message : String(err))
    } finally {
      setAgregando(false)
    }
  }

  function elegir(id: number): void {
    if (id === NINGUNA) {
      onChange(null)
      return
    }
    if (id !== NUEVO) {
      onChange(id)
      return
    }
    const nombre = nombreNuevo
    // Si se parece a uno que ya existe (VAMAS y BAMAS), se pregunta antes de crearlo
    const similares = parecidos(nombre, opciones)
    if (similares.length === 0) {
      void agregar(nombre)
      return
    }
    const ventana = modal.confirm({
      title: `"${nombre}" se parece a ${similares.length === 1 ? 'una' : 'otras'} que ya existe${similares.length === 1 ? '' : 'n'}`,
      content: (
        <>
          <p>¿Quiso decir alguna de estas? Elíjala para no crear la misma {que} dos veces:</p>
          <Space wrap>
            {similares.map((s) => (
              <Button
                key={s.id}
                type="primary"
                onClick={() => {
                  ventana.destroy()
                  setBusqueda('')
                  onChange(s.id)
                }}
              >
                Usar {s.nombre}
              </Button>
            ))}
          </Space>
        </>
      ),
      okText: `Crear ${nombre} de todas formas`,
      okButtonProps: { danger: true },
      cancelText: 'Volver',
      onOk: () => agregar(nombre)
    })
  }

  return (
    <AyudaControl
      ayuda={
        puedeAgregar
          ? `Elija la ${que} existente. Si escribe una nueva, se pedirá revisar su creación.`
          : `Elija una ${que} de la lista. Si no existe, solicite su creación al administrador.`
      }
    >
      <Select
        showSearch
        value={value ?? undefined}
        searchValue={busqueda}
        // No deja escribir mas de 10 caracteres
        onSearch={(texto) => setBusqueda(texto.slice(0, MAXIMO))}
        onChange={elegir}
        optionFilterProp="label"
        loading={agregando}
        disabled={disabled}
        placeholder={
          disabled
            ? '-'
            : puedeAgregar
              ? `Elija la ${que} o escríbala si no está (ej.: ${EJEMPLO[que] ?? 'DIGTIC'})`
              : `Elija la ${que} de la lista`
        }
        notFoundContent={
          !puedeAgregar
            ? `No está en la lista. Déjela vacía y avise al administrador para que la agregue.`
            : busqueda && !valido(nombreNuevo)
              ? 'Solo letras, sin números, de 2 a 10 caracteres'
              : `No está en la lista: escriba la ${que} para agregarla`
        }
        options={lista}
      />
    </AyudaControl>
  )
}

export default SelectorAbreviado
