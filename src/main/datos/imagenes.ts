import { createHash } from 'crypto'
import { pool } from '../db'

export interface Imagen {
  tipo: 'image/png' | 'image/svg+xml'
  datos: Buffer
}

// Imágenes que la app puede pedir (migración 007). Otra clave no se busca.
export const CLAVES_IMAGEN = ['sello_fae', 'icono_app', 'escudo_ecuador', 'logo_fae'] as const
export type ClaveImagen = (typeof CLAVES_IMAGEN)[number]

// Lee una imagen de la base. Vuelve a calcular la huella SHA-256 y, si no coincide con la guardada,
// no la usa (imagen dañada). null si no está cargada o no se pudo leer.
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
