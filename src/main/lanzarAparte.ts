import { spawn } from 'child_process'
import { existsSync } from 'fs'
import { join } from 'path'

// Abrir un programa aparte de la app, que siga vivo aunque el HelpDesk se cierre (2026-11-18 y 19).
// Lo abre un PowerShell corto con Start-Process, que lo deja independiente y termina. Así porque,
// probado en la PC de la oficina:
// - con spawn "detached", PowerShell se cerraba solo al instante y no aparecía ninguna ventana;
// - con windowsHide, Windows aplica "oculto" a la PRIMERA ventana del programa y quedaba invisible.
// Los argumentos van en -EncodedCommand para que las comillas de las rutas lleguen enteras.
// Lo usan los scripts de backup y restauración (restaurar.ts) y el instalador de las
// actualizaciones (actualizador.ts).

// PowerShell por su ruta completa: si el PATH de la PC está dañado, igual se encuentra
export function powershell(): string {
  const ruta = join(
    process.env.SystemRoot ?? 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe'
  )
  return existsSync(ruta) ? ruta : 'powershell.exe'
}

// Se resuelve cuando Windows ya lo abrió; si no pudo, se rechaza con el motivo
export function lanzarAparte(programa: string, argumentos: string[]): Promise<void> {
  const comillas = (t: string): string => `'${t.replace(/'/g, "''")}'`
  const lista = argumentos.length ? ` -ArgumentList ${comillas(argumentos.join(' '))}` : ''
  const orden = `Start-Process -FilePath ${comillas(programa)}${lista}`
  return new Promise((resolver, rechazar) => {
    const lanzador = spawn(
      powershell(),
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-EncodedCommand',
        Buffer.from(orden, 'utf16le').toString('base64')
      ],
      { stdio: 'ignore', windowsHide: true }
    )
    lanzador.once('error', (err) =>
      rechazar(new Error(`Windows no dejó abrir PowerShell (${err.message}).`))
    )
    lanzador.once('exit', (codigo) =>
      codigo === 0
        ? resolver()
        : rechazar(new Error(`Windows no dejó abrir el programa (código ${codigo}).`))
    )
  })
}
