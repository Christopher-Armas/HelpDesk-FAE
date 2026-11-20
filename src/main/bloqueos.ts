import { BrowserWindow, Menu } from 'electron'
import { factorEscala } from './escala'
import { is } from '@electron-toolkit/utils'
import { anotarError } from './registroErrores'

// En el programa instalado se bloquea lo que un usuario puede hacer sin querer y que rompe la app.
// Mientras se programa (npm run dev) todo queda libre, salvo que se quiera probar el bloqueo con:
//   PowerShell:  $env:HELPDESK_BLOQUEO = '1'; npm run dev
export const bloqueado = !is.dev || process.env['HELPDESK_BLOQUEO'] === '1'

// Teclas que no hacen nada en el programa instalado
function teclaBloqueada(e: Electron.Input): boolean {
  const ctrl = e.control || e.meta
  const tecla = e.key.toLowerCase()
  // Herramientas de desarrollador (ven y cambian el codigo)
  if (e.key === 'F12') return true
  if (ctrl && e.shift && ['i', 'j', 'c'].includes(tecla)) return true
  // Recargar: se perderia el ticket a medias de Altas
  if (e.key === 'F5') return true
  if (ctrl && tecla === 'r') return true
  // Cerrar la ventana por accidente
  if (ctrl && tecla === 'w') return true
  // Zoom: las pantallas se descuadran
  if (ctrl && ['+', '-', '=', '0', 'add', 'subtract'].includes(tecla)) return true
  // Ver el codigo de la pagina, imprimir la pantalla tal cual, buscar del navegador
  if (ctrl && ['u', 'p', 'f'].includes(tecla)) return true
  return false
}

// Se llama una vez, antes de crear la ventana: sin menu (Alt ya no muestra Archivo, Editar, Ver…)
export function bloquearMenu(): void {
  if (bloqueado) Menu.setApplicationMenu(null)
}

// Se llama con cada ventana
export function protegerVentana(ventana: BrowserWindow): void {
  const contenido = ventana.webContents

  // Si la pantalla falla por dentro (queda en blanco), se vuelve a abrir sola
  contenido.on('render-process-gone', (_e, detalle) => {
    if (detalle.reason !== 'clean-exit' && !ventana.isDestroyed()) contenido.reload()
  })

  // Arrastrar un archivo a la ventana haria que la app se reemplace por ese archivo
  contenido.on('will-navigate', (evento, url) => {
    if (url !== contenido.getURL()) evento.preventDefault()
  })

  if (!bloqueado) return

  contenido.on('before-input-event', (evento, entrada) => {
    if (entrada.type === 'keyDown' && teclaBloqueada(entrada)) evento.preventDefault()
  })
  // Ctrl + rueda del mouse o pellizco en el touchpad tampoco hacen zoom: se vuelve al tamano que
  // corresponde a este monitor (escala.ts)
  contenido.on('did-finish-load', () => {
    contenido.setZoomFactor(factorEscala(ventana))
    void contenido.setVisualZoomLevelLimits(1, 1).catch((err) => anotarError('limitar zoom', err))
  })
  contenido.on('zoom-changed', () => contenido.setZoomFactor(factorEscala(ventana)))
  // Por si acaso se abrieran por otro camino
  contenido.on('devtools-opened', () => contenido.closeDevTools())
}
