import { app } from 'electron'
import { execFile } from 'child_process'
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { manejar } from './ipcSeguro'
import { exigirMaestro } from './sesion'
import { estaConectado } from './conexion'
import { anotar } from './registroErrores'
import { lanzarAparte, powershell } from './lanzarAparte'
import { rutaConfig } from './configuracion'
import { armarRevision, type DatosRevision, type Revision } from '../shared/revisionRespaldo'

// Backup y restauracion desde la app: quienes se quedan con el sistema no son tecnicos. Abre los scripts con ventanas de db/respaldos: asistente_restaurar.ps1
// (restaurar) y copiar_a_usb.ps1 (backup externo).
// - Solo en la PC servidor: la que tiene la conexion "admin" en config.json y los scripts.
// - Desde el menu (Administracion del sistema, Backup y restauracion): solo el administrador.
// - Restaurar desde la pantalla de inicio: solo cuando no hay conexion con la base (si la base esta
//   danada no se puede iniciar sesion). Ahi el asistente pide siempre la frase del respaldo.
// A prueba de fallas en otras PCs (2026-11-18): antes de usarlo, la Revision de esta PC
// (revisar.ps1 y revisionRespaldo.ts) dice que falta; y al abrir un script se espera su aviso de
// que de verdad arranco.

// Los scripts: en el programa instalado, el codigo va empaquetado en app.asar y PowerShell no puede
// leer ahi; van aparte en app.asar.unpacked (asarUnpack de electron-builder.yml)
const carpetaScripts = (): string =>
  join(app.getAppPath(), 'db', 'respaldos').replace(/app\.asar([\\/])/, 'app.asar.unpacked$1')
const script = (nombre: string): string => join(carpetaScripts(), nombre)
const NECESARIOS = [
  'asistente_restaurar.ps1',
  'copiar_a_usb.ps1',
  'respaldo.ps1',
  'cifrado.ps1',
  'comun.ps1',
  'revisar.ps1'
]

function leerConfig(): { admin?: unknown; respaldo?: { carpeta?: string } } | null {
  try {
    return JSON.parse(readFileSync(rutaConfig(), 'utf-8'))
  } catch {
    return null
  }
}

export function esPcServidor(): boolean {
  return Boolean(leerConfig()?.admin) && existsSync(script('asistente_restaurar.ps1'))
}

// Carpeta de respaldos: la que encontro la ultima revision; si no hubo, la misma regla de
// comun.ps1 (config.json, D:, o el disco de Windows)
let ultimaCarpeta: string | null = null
function carpetaRespaldos(): string {
  if (ultimaCarpeta) return ultimaCarpeta
  const deConfig = leerConfig()?.respaldo?.carpeta
  if (deConfig) return deConfig
  if (existsSync('D:\\')) return 'D:\\Respaldos_HelpDesk'
  return join(process.env.SystemDrive ?? 'C:', '\\', 'Respaldos_HelpDesk')
}

export interface RespaldoDisponible {
  nombre: string
  fecha: string
  megas: number
}

const esperar = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

// Abre un script de db/respaldos aparte de la app (lanzarAparte.ts) y espera hasta 30 s el archivo
// de senal que el script escribe al arrancar: si no llega, la pantalla lo dice y explica como
// abrirlo a mano, en vez de decir "se abrio" sin que se vea nada.
async function abrirScript(nombre: string, extra: string[], aMano: string): Promise<void> {
  const ruta = script(nombre)
  if (!existsSync(ruta)) {
    throw new Error(`Falta el archivo ${nombre}. Vuelva a instalar el HelpDesk en esta PC.`)
  }
  const senal = join(tmpdir(), `helpdesk_senal_${Date.now()}.txt`)
  try {
    await lanzarAparte(powershell(), [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-WindowStyle',
      'Hidden',
      '-File',
      `"${ruta}"`,
      '-Config',
      `"${rutaConfig()}"`,
      '-Senal',
      `"${senal}"`,
      ...extra
    ])
  } catch (err) {
    const motivo = err instanceof Error ? err.message : String(err)
    anotar('ERROR', nombre, motivo)
    throw new Error(`${motivo} ${aMano}`)
  }
  for (let i = 0; i < 60; i++) {
    if (existsSync(senal)) {
      rmSync(senal, { force: true })
      return
    }
    await esperar(500)
  }
  anotar('ERROR', nombre, 'La ventana no llegó a abrirse en 30 segundos (no llegó la señal)')
  throw new Error(`La ventana no llegó a abrirse en 30 segundos. ${aMano}`)
}

// Saca un respaldo ahora con respaldo.ps1 (el mismo de la tarea diaria, cifrado) y espera a que
// termine. Devuelve el nombre del archivo nuevo; si no aparece, falla y no se sigue (lo usa
// encerar.ts antes de borrar).
export function respaldoAhora(): Promise<string> {
  const ruta = script('respaldo.ps1')
  if (!existsSync(ruta)) {
    return Promise.reject(
      new Error('Falta el archivo respaldo.ps1. Vuelva a instalar el HelpDesk en esta PC.')
    )
  }
  const desde = Date.now() - 5000
  return new Promise((resolver, rechazar) => {
    execFile(
      powershell(),
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ruta, '-Config', rutaConfig()],
      { windowsHide: true, timeout: 10 * 60000, encoding: 'utf8' },
      (err) => {
        const carpeta = carpetaRespaldos()
        let nuevo: string | undefined
        try {
          nuevo = readdirSync(carpeta)
            .filter((n) => n.startsWith('HelpDesk_') && statSync(join(carpeta, n)).mtimeMs >= desde)
            .sort()
            .pop()
        } catch {
          nuevo = undefined
        }
        if (nuevo) {
          resolver(join(carpeta, nuevo))
          return
        }
        const motivo = err ? err.message.split('\n')[0] : 'no apareció el archivo del respaldo'
        anotar('ERROR', 'respaldo antes de encerar', motivo)
        rechazar(
          new Error(
            'No se pudo sacar el respaldo, así que no se borró nada. Revise Backup y restauración.'
          )
        )
      }
    )
  })
}

// Corre revisar.ps1 y arma la lista. No falla nunca: si algo sale mal, eso mismo es lo que muestra.
function revisar(): Promise<Revision> {
  const scriptsFaltan = NECESARIOS.filter((n) => !existsSync(script(n)))
  if (scriptsFaltan.includes('revisar.ps1') || scriptsFaltan.includes('comun.ps1')) {
    return Promise.resolve(
      armarRevision(null, { scriptsFaltan, fallaPowerShell: 'No se pudo revisar.' })
    )
  }
  return new Promise((resolver) => {
    execFile(
      powershell(),
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        script('revisar.ps1'),
        '-Config',
        rutaConfig()
      ],
      { windowsHide: true, timeout: 60000, encoding: 'utf8' },
      (err, salida) => {
        const linea = salida
          .split(/\r?\n/)
          .reverse()
          .find((l) => l.trim().startsWith('{'))
        let datos: DatosRevision | null = null
        try {
          datos = linea ? JSON.parse(linea) : null
        } catch {
          datos = null
        }
        const fallaPowerShell = datos
          ? undefined
          : err
            ? `PowerShell no terminó la revisión (${err.killed ? 'tardó más de 1 minuto' : err.message.split('\n')[0]}).`
            : 'La revisión no devolvió datos.'
        const r = armarRevision(datos, { scriptsFaltan, fallaPowerShell })
        if (r.carpeta) ultimaCarpeta = r.carpeta
        const mal = r.puntos.filter((x) => x.estado === 'error').map((x) => x.clave)
        if (mal.length) anotar('AVISO', 'revisión de la PC', `Falta: ${mal.join(', ')}`)
        resolver(r)
      }
    )
  })
}

export function registrarIpcRestaurar(): void {
  manejar('restaurar:disponible', (): boolean => esPcServidor())

  // Revision de esta PC: que falta para sacar el backup externo o restaurar
  manejar('respaldo:revisar', async (): Promise<Revision> => {
    await exigirMaestro()
    return revisar()
  })

  // Los respaldos mas recientes, para que el administrador vea cual se va a usar
  manejar('restaurar:respaldos', async (): Promise<RespaldoDisponible[]> => {
    await exigirMaestro()
    const carpeta = carpetaRespaldos()
    try {
      return readdirSync(carpeta)
        .filter((n) => /^HelpDesk_.*\.backup(\.cifrado)?$/.test(n))
        .map((nombre) => {
          const s = statSync(join(carpeta, nombre))
          return { nombre, fecha: s.mtime.toISOString(), megas: Math.round(s.size / 104857.6) / 10 }
        })
        .sort((a, b) => b.fecha.localeCompare(a.fecha))
        .slice(0, 10)
    } catch {
      return []
    }
  })

  // Hacer Backup externo (2026-11-18): saca un respaldo en ese momento y lo copia, con los que
  // falten, a la memoria o disco conectado
  manejar('respaldo:usb', async (): Promise<void> => {
    await exigirMaestro()
    if (!esPcServidor()) throw new Error('El backup externo solo se puede sacar en la PC servidor.')
    return abrirScript(
      'copiar_a_usb.ps1',
      ['-RespaldarAntes'],
      `Ábralo a mano: en la carpeta ${carpetaScripts()}, clic derecho en copiar_a_usb.ps1 y "Ejecutar con PowerShell".`
    )
  })

  manejar('restaurar:abrir', async (_e, desde: unknown): Promise<void> => {
    if (!esPcServidor()) throw new Error('Restaurar el sistema solo se puede en la PC servidor.')
    const deInicio = desde === 'inicio'
    if (deInicio) {
      // Sin sesion, solo si de verdad no hay conexion con la base
      if (estaConectado()) {
        throw new Error(
          'Hay conexión con la base: ingrese como administrador y use Backup y restauración.'
        )
      }
    } else {
      await exigirMaestro()
    }
    return abrirScript(
      'asistente_restaurar.ps1',
      deInicio ? ['-PedirFrase'] : [],
      `Ábralo a mano: en la carpeta ${carpetaScripts()}, clic derecho en asistente_restaurar.ps1 y "Ejecutar con PowerShell".`
    )
  })
}
