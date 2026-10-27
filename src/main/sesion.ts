import { ipcMain } from 'electron'
import { pool } from './db'
import type { Sesion } from '../shared/tipos'

// Quién entró a la app (migración 017). Vive en el proceso principal: la pantalla no puede
// cambiarla sola, solo pedir entrar o salir. Se pierde al cerrar la app.
let sesionActual: Sesion | null = null

export function obtenerSesion(): Sesion | null {
  return sesionActual
}

// Para las funciones de administrador (Reportes, Actualizar escalafón): si no entró un
// administrador, no se hace nada aunque la pantalla lo pida
export function exigirAdministrador(): void {
  if (sesionActual?.rol !== 'admin') throw new Error('Solo el administrador puede hacer esto.')
}

export function registrarIpcSesion(): void {
  ipcMain.handle('sesion:obtener', (): Sesion | null => sesionActual)

  // Técnico: elige su nombre, sin clave por ahora. Se comprueba que exista y esté activo.
  ipcMain.handle('sesion:tecnico', async (_e, tecnicoId: unknown): Promise<Sesion> => {
    const id = Number(tecnicoId)
    if (!Number.isInteger(id) || id <= 0) throw new Error('Elija su nombre.')
    const { rows } = await pool.query<{ id: number; nombres: string }>(
      'SELECT id, nombres FROM tecnicos WHERE id = $1 AND activo',
      [id]
    )
    if (!rows[0]) throw new Error('Ese técnico ya no está activo.')
    sesionActual = { rol: 'tecnico', id: rows[0].id, nombre: rows[0].nombres }
    return sesionActual
  })

  // Administrador: usuario y clave, verificados en la base (la clave nunca sale de ahí)
  ipcMain.handle('sesion:admin', async (_e, usuario: unknown, clave: unknown): Promise<Sesion> => {
    const u = String(usuario ?? '').trim()
    const c = String(clave ?? '')
    if (!u || !c) throw new Error('Escriba el usuario y la clave.')
    const { rows } = await pool.query<{
      id: number | null
      nombre: string | null
      clave_temporal: boolean | null
    }>('SELECT id, nombre, clave_temporal FROM verificar_administrador($1, $2)', [u, c])
    if (!rows[0]?.id) throw new Error('Usuario o clave incorrectos.')
    sesionActual = {
      rol: 'admin',
      id: rows[0].id,
      nombre: rows[0].nombre ?? u,
      usuario: u.toLowerCase(),
      claveTemporal: rows[0].clave_temporal === true
    }
    return sesionActual
  })

  ipcMain.handle('sesion:cerrar', (): void => {
    sesionActual = null
  })

  // Cambiar la clave del administrador que entró (migración 018). Devuelve el código de
  // recuperación nuevo, que la pantalla muestra una sola vez.
  ipcMain.handle(
    'sesion:cambiar-clave',
    async (_e, actual: unknown, nueva: unknown): Promise<string> => {
      exigirAdministrador()
      const { rows } = await pool.query<{ codigo: string | null }>(
        'SELECT cambiar_clave($1, $2, $3) AS codigo',
        [sesionActual?.usuario, String(actual ?? ''), String(nueva ?? '')]
      )
      if (!rows[0]?.codigo) throw new Error('La clave actual no es correcta.')
      if (sesionActual) sesionActual = { ...sesionActual, claveTemporal: false }
      return rows[0].codigo
    }
  )

  // "¿Olvidó su clave?": usuario + código de recuperación + clave nueva, sin haber entrado.
  // Devuelve el código nuevo (el usado ya no sirve).
  ipcMain.handle(
    'sesion:recuperar',
    async (_e, usuario: unknown, codigo: unknown, nueva: unknown): Promise<string> => {
      const u = String(usuario ?? '').trim()
      if (!u || !String(codigo ?? '').trim()) throw new Error('Escriba el usuario y el código.')
      const { rows } = await pool.query<{ codigo: string | null }>(
        'SELECT recuperar_clave($1, $2, $3) AS codigo',
        [u, String(codigo ?? ''), String(nueva ?? '')]
      )
      if (!rows[0]?.codigo) throw new Error('Usuario o código incorrectos.')
      return rows[0].codigo
    }
  )
}
