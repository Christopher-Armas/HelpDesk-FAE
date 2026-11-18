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

// Abre un script de db/respaldos aparte de la app. Lo abre un PowerShell corto con Start-Process,
// que deja el script como un programa independiente y termina; si ese PowerShell corto no termina
// bien, la pantalla lo dice. Así se abre porque (2026-11-18, probado en la PC de la oficina):
// - con "detached", PowerShell se cerraba solo al instante y no aparecía ninguna ventana;
// - con windowsHide, Windows aplica "oculto" a la PRIMERA ventana del script y quedaba invisible.
// Los argumentos van en -EncodedCommand para que las comillas de las rutas lleguen enteras.
function abrirScript(script: string, extra: string[]): Promise<void> {
  const comillas = (t: string): string => `'${t.replace(/'/g, "''")}'`
  const argumentos = [
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-WindowStyle',
    'Hidden',
    '-File',
    `"${script}"`,
    ...extra
  ].join(' ')
  const orden = `Start-Process -FilePath powershell.exe -ArgumentList ${comillas(argumentos)}`
  return new Promise((resolver, rechazar) => {
    const lanzador = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-EncodedCommand',
        Buffer.from(orden, 'utf16le').toString('base64')
      ],
      { stdio: 'ignore', windowsHide: true }
    )
    lanzador.once('error', (err) => rechazar(new Error(`No se pudo abrir: ${err.message}`)))
    lanzador.once('exit', (codigo) =>
      codigo === 0 ? resolver() : rechazar(new Error(`No se pudo abrir (código ${codigo}).`))
    )
  })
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

  // Respaldo en USB o disco (2026-11-18): saca un respaldo en ese momento y lo copia, con los que
  // falten, a la memoria o disco conectado (copiar_a_usb.ps1, el de "Copiar respaldos a USB.bat")
  manejar('respaldo:usb', (): Promise<void> => {
    exigirAdministrador()
    if (!esPcServidor())
      throw new Error('El respaldo en USB solo se puede sacar en la PC servidor.')
    return abrirScript(join(app.getAppPath(), 'db', 'respaldos', 'copiar_a_usb.ps1'), [
      '-RespaldarAntes'
    ])
  })

  manejar('restaurar:abrir', (_e, desde: unknown): Promise<void> => {
    if (!esPcServidor()) throw new Error('Restaurar el sistema solo se puede en la PC servidor.')
    const deInicio = desde === 'inicio'
    if (deInicio) {
      // Sin sesión, solo si de verdad no hay conexión con la base
      if (estaConectado()) {
        throw new Error(
          'Hay conexión con la base: ingrese como administrador y use Backup y restauración.'
        )
      }
    } else {
      exigirAdministrador()
    }
    return abrirScript(asistente(), deInicio ? ['-PedirFrase'] : [])
  })
}
