import { app } from 'electron'
import { execFile, spawn } from 'child_process'
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { manejar } from './ipcSeguro'
import { exigirAdministrador } from './sesion'
import { estaConectado } from './conexion'
import { anotar } from './registroErrores'
import { armarRevision, type DatosRevision, type Revision } from '../shared/revisionRespaldo'

// Backup y restauración desde la app (pedido de Christopher, 2026-11-18: quienes se quedan con el
// sistema no son técnicos). Abre los scripts con ventanas de db/respaldos: asistente_restaurar.ps1
// (el de "Restaurar HelpDesk.bat") y copiar_a_usb.ps1 (el de "Copiar respaldos a USB.bat").
// - Solo en la PC servidor: la que tiene la conexión "admin" en config.json y los scripts.
// - Desde el menú (Actualizar la base, Backup y restauración): solo el administrador.
// - Restaurar desde la pantalla de inicio: solo cuando no hay conexión con la base (si la base está
//   dañada no se puede iniciar sesión). Ahí el asistente pide siempre la frase del respaldo.
// A prueba de fallas en otras PCs (2026-11-18): antes de usarlo, la Revisión de esta PC
// (revisar.ps1 y revisionRespaldo.ts) dice qué falta; y al abrir un script se espera su aviso de
// que de verdad arrancó.

// Los scripts: en el programa instalado, el código va empaquetado en app.asar y PowerShell no puede
// leer ahí; van aparte en app.asar.unpacked (asarUnpack de electron-builder.yml)
const carpetaScripts = (): string =>
  join(app.getAppPath(), 'db', 'respaldos').replace(/app\.asar([\\/])/, 'app.asar.unpacked$1')
const script = (nombre: string): string => join(carpetaScripts(), nombre)
const rutaConfig = (): string => join(app.getAppPath(), 'config.json')
const NECESARIOS = [
  'asistente_restaurar.ps1',
  'copiar_a_usb.ps1',
  'respaldo.ps1',
  'cifrado.ps1',
  'comun.ps1',
  'revisar.ps1'
]

// PowerShell por su ruta completa: si el PATH de la PC está dañado, igual se encuentra
function powershell(): string {
  const ruta = join(
    process.env.SystemRoot ?? 'C:\\Windows',
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe'
  )
  return existsSync(ruta) ? ruta : 'powershell.exe'
}

function leerConfig(): { admin?: unknown; respaldo?: { carpeta?: string } } | null {
  try {
    return JSON.parse(readFileSync(rutaConfig(), 'utf-8'))
  } catch {
    return null
  }
}

function esPcServidor(): boolean {
  return Boolean(leerConfig()?.admin) && existsSync(script('asistente_restaurar.ps1'))
}

// Carpeta de respaldos: la que encontró la última revisión; si no hubo, la misma regla de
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

// Abre un script de db/respaldos aparte de la app. Lo abre un PowerShell corto con Start-Process,
// que deja el script como un programa independiente y termina. Así se abre porque (2026-11-18,
// probado en la PC de la oficina):
// - con "detached", PowerShell se cerraba solo al instante y no aparecía ninguna ventana;
// - con windowsHide, Windows aplica "oculto" a la PRIMERA ventana del script y quedaba invisible.
// Los argumentos van en -EncodedCommand para que las comillas de las rutas lleguen enteras.
// Después espera hasta 30 s el archivo de señal que el script escribe al arrancar: si no llega, la
// pantalla lo dice y explica cómo abrirlo a mano, en vez de decir "se abrió" sin que se vea nada.
async function abrirScript(nombre: string, extra: string[], aMano: string): Promise<void> {
  const ruta = script(nombre)
  if (!existsSync(ruta)) {
    throw new Error(`Falta el archivo ${nombre}. Vuelva a instalar el HelpDesk en esta PC.`)
  }
  const senal = join(tmpdir(), `helpdesk_senal_${Date.now()}.txt`)
  const comillas = (t: string): string => `'${t.replace(/'/g, "''")}'`
  const argumentos = [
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
  ].join(' ')
  const orden = `Start-Process -FilePath ${comillas(powershell())} -ArgumentList ${comillas(argumentos)}`
  await new Promise<void>((resolver, rechazar) => {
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
    lanzador.once('error', (err) => {
      anotar('ERROR', nombre, `Windows no dejó abrir PowerShell: ${err.message}`)
      rechazar(new Error(`Windows no dejó abrir PowerShell (${err.message}). ${aMano}`))
    })
    lanzador.once('exit', (codigo) => {
      if (codigo === 0) return resolver()
      anotar('ERROR', nombre, `Windows no dejó abrir la ventana (código ${codigo})`)
      rechazar(new Error(`Windows no dejó abrir la ventana (código ${codigo}). ${aMano}`))
    })
  })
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

  // Revisión de esta PC: qué falta para sacar el backup externo o restaurar
  manejar('respaldo:revisar', (): Promise<Revision> => {
    exigirAdministrador()
    return revisar()
  })

  // Los respaldos más recientes, para que el administrador vea cuál se va a usar
  manejar('restaurar:respaldos', (): RespaldoDisponible[] => {
    exigirAdministrador()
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
  manejar('respaldo:usb', (): Promise<void> => {
    exigirAdministrador()
    if (!esPcServidor()) throw new Error('El backup externo solo se puede sacar en la PC servidor.')
    return abrirScript(
      'copiar_a_usb.ps1',
      ['-RespaldarAntes'],
      `Ábralo a mano: en la carpeta ${carpetaScripts()}, clic derecho en copiar_a_usb.ps1 y "Ejecutar con PowerShell".`
    )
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
    return abrirScript(
      'asistente_restaurar.ps1',
      deInicio ? ['-PedirFrase'] : [],
      `Ábralo a mano: en la carpeta ${carpetaScripts()}, clic derecho en asistente_restaurar.ps1 y "Ejecutar con PowerShell".`
    )
  })
}
