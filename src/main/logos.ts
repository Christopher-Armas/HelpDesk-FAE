import { imagenComoDatos } from './datos/imagenes'
import type { LogosOrden } from '../shared/tipos'

export async function logosOrden(): Promise<LogosOrden> {
  const [cabecera, fondo] = await Promise.all([
    imagenComoDatos('hoja_logo'),
    imagenComoDatos('hoja_marca_agua')
  ])
  return { logo: cabecera, marcaAgua: fondo }
}
