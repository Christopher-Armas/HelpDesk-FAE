import { screen, type BrowserWindow } from 'electron'

// Tamaño de la pantalla según el monitor (2026-11-02): la app se veía distinta en la PC de casa,
// la de la oficina y la laptop de Rosa, porque cada una tiene otra resolución y otra escala de
// Windows (100 %, 125 %, 150 %). Las pantallas se diseñaron para un ancho de 1600 puntos; en un
// monitor más angosto todo se achica en proporción, para que quepa igual en todas las PC.
const ANCHO_DISEÑO = 1600
// No se achica más de esto: por debajo la letra ya no se lee bien (con 0,75 y letra 13 quedaba
// muy chica, 2026-11-02)
const MINIMO = 0.85

export function factorEscala(ventana: BrowserWindow): number {
  const { width } = screen.getDisplayMatching(ventana.getBounds()).workAreaSize
  return Math.min(1, Math.max(MINIMO, width / ANCHO_DISEÑO))
}

// Aplica el factor ahora y cada vez que cambie el monitor o su escala
export function ajustarEscala(ventana: BrowserWindow): void {
  const aplicar = (): void => {
    if (!ventana.isDestroyed()) ventana.webContents.setZoomFactor(factorEscala(ventana))
  }
  ventana.webContents.on('did-finish-load', aplicar)
  ventana.on('moved', aplicar)
  screen.on('display-metrics-changed', aplicar)
  ventana.on('closed', () => screen.removeListener('display-metrics-changed', aplicar))
}
