import { app, BrowserWindow } from 'electron'
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync
} from 'fs'
import { release } from 'os'
import { join } from 'path'
import {
  esInesperado,
  formatearEntrada,
  leerEntradas,
  type EntradaRegistro,
  type NivelRegistro
} from '../shared/registroErrores'

export { esInesperado }

// Registro de errores de esta PC (2026-11-19): un archivo por mes en la carpeta de datos de la app
// (userData\registros\errores_AAAA-MM.log), que se puede escribir aunque el HelpDesk este instalado.
// Anota los errores inesperados del programa y de la pantalla, la pantalla que se cierra o se
// cuelga, la conexion que se pierde o vuelve y cada inicio con su version. Los datos personales se
// tapan antes de escribir (shared/registroErrores.ts). Nunca hace fallar a la app: si no puede
// escribir, sigue sin registrar.

const MAX_BYTES = 5 * 1024 * 1024 // por archivo: si un error se repite sin parar, no llena el disco
const MESES_GUARDADOS = 6

export const carpetaRegistros = (): string => join(app.getPath('userData'), 'registros')
const archivoDelMes = (d = new Date()): string =>
  join(carpetaRegistros(), `errores_${d.toISOString().slice(0, 7)}.log`)

const ahora = (): string => {
  const d = new Date()
  const dos = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())} ${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`
}

// El texto de un error: el mensaje y las primeras lineas de donde ocurrio
export function textoDelError(err: unknown): string {
  if (err instanceof Error) {
    const donde = (err.stack ?? '').split('\n').slice(1, 5).join(' ')
    const codigo = (err as { code?: unknown }).code
    return `${err.name}: ${err.message}${codigo ? ` (código ${codigo})` : ''} ${donde}`
  }
  return String(err)
}

let llenoAvisado = false
export function anotar(nivel: NivelRegistro, donde: string, que: string): void {
  try {
    mkdirSync(carpetaRegistros(), { recursive: true })
    const archivo = archivoDelMes()
    if (existsSync(archivo) && statSync(archivo).size > MAX_BYTES) {
      if (llenoAvisado) return
      llenoAvisado = true
      que = 'El registro de este mes llegó a 5 MB: no se anotan más errores hasta el próximo mes.'
      nivel = 'AVISO'
      donde = 'registro'
    }
    appendFileSync(
      archivo,
      formatearEntrada({ fecha: ahora(), nivel, donde, que }) + '\r\n',
      'utf8'
    )
  } catch {
    // Sin registro no se detiene la app
  }
}

export const anotarError = (donde: string, err: unknown): void =>
  anotar('ERROR', donde, textoDelError(err))

// Las ultimas entradas (del mes actual y del anterior), la mas nueva primero
export function ultimasEntradas(cuantas = 300): EntradaRegistro[] {
  const hoy = new Date()
  const anterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 15)
  const entradas: EntradaRegistro[] = []
  for (const archivo of [archivoDelMes(anterior), archivoDelMes(hoy)]) {
    try {
      entradas.push(...leerEntradas(readFileSync(archivo, 'utf8')))
    } catch {
      // Ese mes no tiene registro
    }
  }
  return entradas.reverse().slice(0, cuantas)
}

// Al iniciar: borra los registros de mas de 6 meses, anota el inicio y atrapa lo que se escape
export function iniciarRegistro(): void {
  try {
    const limite = new Date()
    limite.setMonth(limite.getMonth() - MESES_GUARDADOS)
    const minimo = `errores_${limite.toISOString().slice(0, 7)}.log`
    for (const n of readdirSync(carpetaRegistros())) {
      if (/^errores_\d{4}-\d{2}\.log$/.test(n) && n < minimo) {
        rmSync(join(carpetaRegistros(), n), { force: true })
      }
    }
  } catch {
    // Todavia no hay carpeta
  }

  anotar(
    'INICIO',
    'app',
    `HelpDesk ${app.getVersion()} (${app.isPackaged ? 'instalado' : 'desarrollo'}), Windows ${release()}`
  )

  process.on('uncaughtException', (err) => anotarError('programa', err))
  process.on('unhandledRejection', (motivo) => anotarError('programa (promesa)', motivo))

  app.on('render-process-gone', (_e, _contenido, d) =>
    anotar('ERROR', 'pantalla', `La pantalla se cerró sola: ${d.reason} (código ${d.exitCode})`)
  )
  app.on('child-process-gone', (_e, d) => {
    if (d.reason !== 'clean-exit') {
      anotar('ERROR', `proceso ${d.type}`, `Se cerró solo: ${d.reason} (código ${d.exitCode})`)
    }
  })
  app.on('browser-window-created', (_e, ventana: BrowserWindow) => {
    ventana.on('unresponsive', () =>
      anotar('AVISO', 'pantalla', 'La ventana dejó de responder (se colgó)')
    )
    ventana.on('responsive', () => anotar('AVISO', 'pantalla', 'La ventana volvió a responder'))
  })
}
