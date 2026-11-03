import { readFile } from 'fs/promises'
import logo from '../../resources/hoja_logo_limpio.png?asset'
import marcaAgua from '../../resources/hoja_marca_agua_limpia.png?asset'
import type { LogosOrden } from '../shared/tipos'

async function imagen(ruta: string): Promise<string> {
  return `data:image/png;base64,${(await readFile(ruta)).toString('base64')}`
}

export async function logosOrden(): Promise<LogosOrden> {
  const [cabecera, fondo] = await Promise.all([imagen(logo), imagen(marcaAgua)])
  return { logo: cabecera, marcaAgua: fondo }
}
