import { readFile } from 'fs/promises'
import escudoRespaldo from '../../resources/escudo_ecuador.png?asset'
import faeRespaldo from '../../resources/logo_fae.png?asset'
import { obtenerImagen, type ClaveImagen } from './datos/imagenes'
import type { LogosOrden } from '../shared/tipos'

// Logos del encabezado de la orden de trabajo (imágenes de Rosa): escudo del Ecuador a la izquierda
// y logo de la FAE a la derecha. Se usan los de la base (migración 007); si una PC todavía no los
// cargó, los de respaldo que vienen dentro de la app. Así la orden siempre sale con los dos.

async function logo(clave: ClaveImagen, respaldo: string): Promise<string> {
  const img = await obtenerImagen(clave).catch(() => null)
  if (img) return `data:${img.tipo};base64,${img.datos.toString('base64')}`
  const datos = await readFile(respaldo).catch(() => null)
  return datos ? `data:image/png;base64,${datos.toString('base64')}` : ''
}

export async function logosOrden(): Promise<LogosOrden> {
  const [escudo, fae] = await Promise.all([
    logo('escudo_ecuador', escudoRespaldo),
    logo('logo_fae', faeRespaldo)
  ])
  return { escudo, fae }
}
