import { shell } from 'electron'
import { mkdirSync } from 'fs'
import { escuchar, manejar } from '../ipcSeguro'
import { exigirAdministrador } from '../sesion'
import { anotar, carpetaRegistros, ultimasEntradas } from '../registroErrores'
import type { EntradaRegistro } from '../../shared/registroErrores'

// Registro de errores (2026-11-19): la pantalla manda sus errores inesperados y el administrador
// los ve en Ayuda, Registro de errores
export function registrarIpcRegistro(): void {
  // Desde la pantalla: un error que no atrapó nadie, o una pantalla que falló al dibujarse
  escuchar('registro:error', (_e, donde: unknown, que: unknown) => {
    if (typeof que !== 'string') return
    anotar(
      'ERROR',
      `pantalla ${typeof donde === 'string' ? donde.slice(0, 80) : ''}`,
      que.slice(0, 4000)
    )
  })

  manejar('registro:leer', (): EntradaRegistro[] => {
    exigirAdministrador()
    return ultimasEntradas()
  })

  manejar('registro:abrirCarpeta', async (): Promise<void> => {
    exigirAdministrador()
    mkdirSync(carpetaRegistros(), { recursive: true })
    const error = await shell.openPath(carpetaRegistros())
    if (error) throw new Error(`No se pudo abrir la carpeta: ${error}`)
  })
}
