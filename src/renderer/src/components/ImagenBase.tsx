import { useEffect, useState } from 'react'
import type { ClaveImagen } from '../../../shared/imagenes'

interface Props {
  clave: ClaveImagen
  alt: string
  className?: string
}

export default function ImagenBase({ clave, alt, className }: Props): React.JSX.Element {
  const [estado, setEstado] = useState({ clave, imagen: '', error: '' })
  useEffect(() => {
    let vigente = true
    let pedido = 0
    const cargar = (): void => {
      const actual = ++pedido
      window.api.imagenBase(clave).then(
        (imagen) => {
          if (vigente && actual === pedido) setEstado({ clave, imagen, error: '' })
        },
        () => {
          if (vigente && actual === pedido) {
            setEstado({ clave, imagen: '', error: 'Imagen no disponible. Solicite ayuda a TICs.' })
          }
        }
      )
    }
    cargar()
    const quitar = window.api.alCambiarConexion((conectado) => {
      if (conectado) cargar()
    })
    return () => {
      vigente = false
      quitar()
    }
  }, [clave])
  const imagen = estado.clave === clave ? estado.imagen : ''
  const error = estado.clave === clave ? estado.error : ''
  return imagen ? (
    <img src={imagen} alt={alt} className={className} />
  ) : (
    <span role="status" title={error || 'Cargando imagen'}>
      {error || 'Cargando imagen…'}
    </span>
  )
}
