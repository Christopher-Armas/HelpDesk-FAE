import { createHash } from 'crypto'
import { pool } from '../db'
import type { ClaveImagen } from '../../shared/imagenes'

export { CLAVES_IMAGEN, type ClaveImagen } from '../../shared/imagenes'

export interface Imagen {
  tipo: 'image/png' | 'image/svg+xml'
  datos: Buffer
}

// Lee una imagen de la base. Vuelve a calcular la huella SHA-256 y, si no coincide con la guardada,
// no la usa (imagen danada). null si no esta cargada o no se pudo leer.
export async function obtenerImagen(clave: ClaveImagen): Promise<Imagen | null> {
  const { rows } = await pool.query('SELECT tipo, datos, sha256 FROM imagenes WHERE clave = $1', [
    clave
  ])
  const f = rows[0]
  if (!f) return null
  if (f.tipo !== 'image/png' && f.tipo !== 'image/svg+xml') return null
  if (createHash('sha256').update(f.datos).digest('hex') !== f.sha256) return null
  return { tipo: f.tipo, datos: f.datos }
}

// Cache corta y acotada a las claves conocidas, para no transferir los mismos logos en cada hoja.
const cache = new Map<ClaveImagen, { hasta: number; datos: Promise<string> }>()

export function imagenComoDatos(clave: ClaveImagen): Promise<string> {
  const anterior = cache.get(clave)
  if (anterior && anterior.hasta > Date.now()) return anterior.datos
  const datos = obtenerImagen(clave)
    .then((imagen) => {
      if (!imagen) {
        throw new Error(
          'Falta una imagen institucional o está dañada. Solicite a TICs que revise las imágenes del sistema.'
        )
      }
      return `data:${imagen.tipo};base64,${imagen.datos.toString('base64')}`
    })
    .catch((error: unknown) => {
      if (cache.get(clave)?.datos === datos) cache.delete(clave)
      throw error
    })
  cache.set(clave, { hasta: Date.now() + 60_000, datos })
  return datos
}
