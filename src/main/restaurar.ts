import { app } from 'electron'
import { spawn } from 'child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'
import { manejar } from './ipcSeguro'
import { exigirAdministrador } from './sesion'
import { estaConectado } from './conexion'

// Restaurar el sistema desde la app (pedido de Christopher, 2026-11-18: quienes se quedan con el
// sistema no son técnicos). Abre el asistente con ventanas de db/respaldos/asistente_restaurar.ps1,
// el mismo de "Restaurar HelpDesk.bat", que ya se probó con el respaldo real.
// - Solo en la PC servidor: la que tiene la conexión "admin" en config.json y el asistente. En las
//   PCs de los técnicos no aparece.
// - Desde el menú (Actualizar la base, Restaurar sistema): solo el administrador.
// - Desde la pantalla de inicio: solo cuando no hay conexión con la base (si la base está dañada no
//   se puede iniciar sesión). Ahí el asistente pide siempre la frase del respaldo, que guarda el
//   jefe de TICs: sin ella no se restaura.

const CARPETA_RESPALDOS = 'D:\\Respaldos_HelpDesk'
const asistente = (): string => join(app.getAppPath(), 'db', 'respaldos', 'asistente_restaurar.ps1')

function esPcServidor(): boolean {
  try {
    const config = JSON.parse(readFileSync(join(app.getAppPath(), 'config.json'), 'utf-8'))
    return Boolean(config.admin) && existsSync(asistente())
  } catch {
    return false
  }
}

export interface RespaldoDisponible {
  nombre: string
  fecha: string
  megas: number
}

export function registrarIpcRestaurar(): void {
  manejar('restaurar:disponible', (): boolean => esPcServidor())

  // Los respaldos más recientes, para que el administrador vea cuál se va a usar
  manejar('restaurar:respaldos', (): RespaldoDisponible[] => {
    exigirAdministrador()
    if (!existsSync(CARPETA_RESPALDOS)) return []
    return readdirSync(CARPETA_RESPALDOS)
      .filter((n) => /^HelpDesk_.*\.backup(\.cifrado)?$/.test(n))
      .map((nombre) => {
        const s = statSync(join(CARPETA_RESPALDOS, nombre))
        return { nombre, fecha: s.mtime.toISOString(), megas: Math.round(s.size / 104857.6) / 10 }
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .slice(0, 10)
  })

  manejar('restaurar:abrir', (_e, desde: unknown): Promise<void> => {
    if (!esPcServidor()) throw new Error('Restaurar el sistema solo se puede en la PC servidor.')
    const deInicio = desde === 'inicio'
    if (deInicio) {
      // Sin sesión, solo si de verdad no hay conexión con la base
      if (estaConectado()) {
        throw new Error(
          'Hay conexión con la base: ingrese como administrador y use Restaurar sistema.'
        )
      }
    } else {
      exigirAdministrador()
    }
    const argumentos = [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-WindowStyle',
      'Hidden',
      '-File',
      asistente(),
      ...(deInicio ? ['-PedirFrase'] : [])
    ]
    // Aparte de la app: el asistente la cierra antes de cambiar la base. Se espera a que arranque de
    // verdad: si Windows no lo puede abrir, la pantalla lo dice (antes no se enteraba, 2026-11-18).
    return new Promise((resolver, rechazar) => {
      // Sin windowsHide: Windows aplica "oculto" a la PRIMERA ventana del programa, que es la lista
      // de respaldos, y el asistente quedaba abierto pero invisible (2026-11-18). La consola de
      // PowerShell la esconde -WindowStyle Hidden.
      const proceso = spawn('powershell.exe', argumentos, {
        detached: true,
        stdio: 'ignore',
        windowsHide: false
      })
      proceso.once('error', (err) =>
        rechazar(new Error(`No se pudo abrir el asistente: ${err.message}`))
      )
      proceso.once('spawn', () => {
        proceso.unref()
        resolver()
      })
    })
  })
}
