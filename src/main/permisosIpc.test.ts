import { beforeEach, describe, expect, it, vi } from 'vitest'
import { join } from 'path'
import { pathToFileURL } from 'url'

// Permisos de cada canal (permisosIpc.ts, que aplica manejar en ipcSeguro.ts): sin sesion solo
// pasan los canales publicos del ingreso; el usuario solicitante, solo los suyos. Es la
// correccion del hallazgo 1 de la auditoria del 2026-11-20 (acciones sobre tickets sin sesion).
// Se registran los canales reales con Electron y la base simulados, se entra por los canales
// reales de sesion.ts y se comprueba que, sin la sesion correcta, el pedido no llega a la base.

const manejadores = new Map<string, (evento: unknown, ...datos: unknown[]) => unknown>()

vi.mock('electron', () => ({
  ipcMain: {
    handle: (canal: string, f: (evento: unknown, ...datos: unknown[]) => unknown) =>
      manejadores.set(canal, f),
    on: () => undefined
  },
  app: {
    getPath: () => '',
    getVersion: () => '0.0.0',
    getAppPath: () => '',
    isPackaged: false,
    on: () => undefined
  },
  BrowserWindow: { getAllWindows: () => [], fromWebContents: () => null },
  dialog: {},
  shell: {},
  clipboard: {},
  nativeImage: {},
  safeStorage: { isEncryptionAvailable: () => false }
}))
vi.mock('@electron-toolkit/utils', () => ({ is: { dev: false } }))

// La base simulada: responde al ingreso y anota todo lo demas que se le pida
const consultas: string[] = []
vi.mock('./db', () => ({
  configDb: {},
  pool: {
    query: async (sql: string | { text: string }) => {
      const texto = typeof sql === 'string' ? sql : sql.text
      if (texto.includes('verificar_tecnico')) {
        return { rows: [{ id: 1, nombre: 'TECNICO', sin_clave: false }] }
      }
      if (texto.includes('to_regprocedure')) return { rows: [{ ok: true }] }
      if (texto.includes('verificar_solicitante')) {
        return { rows: [{ id: 9, nombre: 'SOLICITANTE', clave_temporal: false }] }
      }
      if (texto.includes('registrar_ingreso')) return { rows: [] }
      consultas.push(texto)
      return { rows: [] }
    }
  }
}))

const { revisarPermisoIpc } = await import('./permisosIpc')
const { registrarIpcSesion } = await import('./sesion')
const { registrarIpcTickets } = await import('./ipc/tickets')
const { registrarIpcAtencion } = await import('./ipc/atencion')
const { registrarIpcModificacion } = await import('./ipc/modificacion')
const { registrarIpcBajas } = await import('./ipc/bajas')
const { registrarIpcConsulta } = await import('./ipc/consulta')
const { registrarIpcPersonal } = await import('./ipc/personal')
const { registrarIpcReportes } = await import('./ipc/reportes')
registrarIpcSesion()
registrarIpcTickets()
registrarIpcAtencion()
registrarIpcModificacion()
registrarIpcBajas()
registrarIpcConsulta()
registrarIpcPersonal()
registrarIpcReportes()

// Un pedido que llega desde la pantalla del HelpDesk (pasa la revision del remitente)
const evento = {
  senderFrame: { url: pathToFileURL(join(__dirname, '../renderer/index.html')).href, parent: null }
}
const pedir = async (canal: string, ...datos: unknown[]): Promise<unknown> => {
  const f = manejadores.get(canal)
  if (!f) throw new Error(`No se registro ${canal}`)
  return f(evento, ...datos)
}
// El error de un pedido, o null si no fallo
const errorDe = async (canal: string, ...datos: unknown[]): Promise<string | null> => {
  try {
    await pedir(canal, ...datos)
    return null
  } catch (err) {
    return err instanceof Error ? err.message : String(err)
  }
}

// Los del hallazgo 1 y los de consultas, personal y reportes
const DE_TICS = [
  'categorias:listar',
  'tickets:recibeEquipos',
  'tickets:reservar',
  'tickets:registrar',
  'atencion:bandeja',
  'atencion:plazos',
  'avisos:listar',
  'atencion:historial',
  'atencion:archivar',
  'atencion:tomar',
  'atencion:solucionar',
  'atencion:espera',
  'atencion:retomar',
  'atencion:reabrir',
  'atencion:devuelto',
  'modificacion:orden',
  'modificacion:corregir',
  'modificacion:categoria',
  'modificacion:guardar-abierto',
  'modificacion:reactivar',
  'bajas:listar',
  'consulta:persona',
  'consulta:numero',
  'consulta:devueltos',
  'consulta:etapa',
  'personal:buscar',
  'personal:buscarNombre',
  'personal:actualizar',
  'grados:listar',
  'repartos:listar',
  'directorias:listar',
  'secciones:listar',
  'subsecciones:listar',
  'reportes:ordenes',
  'reportes:abrir'
]
// Los que la pantalla de ingreso usa sin sesion (la lista de tecnicos para elegir el nombre)
const DEL_INGRESO = ['sesion:obtener', 'tecnicos:listar']
const SIN_SESION = /Entre a la app/
const SOLO_SUS_ORDENES = /solo permite generar sus órdenes/

beforeEach(async () => {
  if (await pedir('sesion:obtener')) await pedir('sesion:cerrar')
  consultas.length = 0
})

describe('permisos de los canales', () => {
  it('estan registrados los canales que se revisan', () => {
    for (const canal of [...DE_TICS, ...DEL_INGRESO]) {
      expect(manejadores.has(canal), canal).toBe(true)
    }
  })

  it('sin sesion se rechazan los de tickets, consultas y personal, sin tocar la base', async () => {
    for (const canal of DE_TICS) expect(await errorDe(canal), canal).toMatch(SIN_SESION)
    expect(consultas).toEqual([])
  })

  it('sin sesion se rechaza todo canal registrado que no sea del ingreso', async () => {
    for (const canal of manejadores.keys()) {
      let publico = true
      try {
        revisarPermisoIpc(canal, null)
      } catch {
        publico = false
      }
      if (publico) continue
      expect(await errorDe(canal), canal).toMatch(SIN_SESION)
    }
    expect(consultas).toEqual([])
  })

  it('el usuario solicitante no puede usar los canales de TICs', async () => {
    await pedir('sesion:usuario', '1712345678', 'Clave2026')
    for (const canal of [...DE_TICS, 'tecnicos:listar']) {
      expect(await errorDe(canal), canal).toMatch(SOLO_SUS_ORDENES)
    }
    expect(consultas).toEqual([])
  })

  it('un tecnico no se rechaza por permisos en ninguno', async () => {
    await pedir('sesion:tecnico', 1, 'Clave2026')
    for (const canal of DE_TICS) {
      const error = (await errorDe(canal)) ?? ''
      expect(error, canal).not.toMatch(SIN_SESION)
      expect(error, canal).not.toMatch(SOLO_SUS_ORDENES)
    }
    expect(consultas.length).toBeGreaterThan(0)
  })

  it('al cerrar la sesion se vuelven a rechazar', async () => {
    await pedir('sesion:tecnico', 1, 'Clave2026')
    await pedir('sesion:cerrar')
    expect(await errorDe('atencion:tomar')).toMatch(SIN_SESION)
    expect(await errorDe('personal:actualizar')).toMatch(SIN_SESION)
  })

  it('la pantalla de ingreso puede listar los tecnicos sin sesion', async () => {
    expect(await errorDe('tecnicos:listar')).toBeNull()
    expect(consultas.length).toBeGreaterThan(0)
    expect(await pedir('sesion:obtener')).toBeNull()
  })

  it('con la clave temporal, el solicitante no genera ordenes hasta cambiarla', () => {
    const temporal = {
      rol: 'usuario' as const,
      id: 9,
      nombre: 'S',
      cedula: '1712345678',
      claveTemporal: true
    }
    expect(() => revisarPermisoIpc('solicitudes:registrar', temporal)).toThrow(/clave temporal/)
    expect(() => revisarPermisoIpc('solicitudes:datos', temporal)).not.toThrow()
    expect(() => revisarPermisoIpc('solicitudes:resumen', temporal)).not.toThrow()
    expect(() => revisarPermisoIpc('personal:actualizar', temporal)).toThrow()
    expect(() => revisarPermisoIpc('solicitudes:actualizar-datos', temporal)).not.toThrow()
  })
})
