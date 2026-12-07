import { hostname } from 'os'
import { ipLocal } from './ipLocal'
import { pool } from './db'
import type { Sesion } from '../shared/tipos'
import { manejar } from './ipcSeguro'

// Quien entro a la app (migracion 017). Vive en el proceso principal: la pantalla no puede
// cambiarla sola, solo pedir entrar o salir. Se pierde al cerrar la app.
let sesionActual: Sesion | null = null

export function obtenerSesion(): Sesion | null {
  return sesionActual
}

// Solo lo llama el inicio cifrado, despues de verificar cuenta, certificado e identidad de base.
export function adoptarSesionInicial(sesion: Sesion): void {
  if (sesionActual) throw new Error('Ya hay una sesión iniciada.')
  sesionActual = sesion
}

// El administrador cerro esta sesion o bloqueo la PC (072). Solo si sigue la misma persona.
export function cerrarSesionRemota(sesion: Sesion): boolean {
  if (sesionActual !== sesion) return false
  anotarIngreso(sesion.rol, sesion.usuario ?? sesion.nombre, 'SALIDA')
  sesionActual = null
  return true
}

// Registro de ingresos (migracion 023): quien entro, quien fallo la clave y quien salio, y desde que
// PC. Si no se puede anotar (por ejemplo, sin conexion), no impide entrar ni salir.
function anotarIngreso(
  rol: Sesion['rol'],
  usuario: string,
  evento: 'ENTRADA' | 'FALLIDO' | 'SALIDA'
): void {
  // Con la IP de la PC (066); si la base todavia no tiene la 066, como antes
  pool
    .query('SELECT registrar_ingreso($1, $2, $3, $4, $5)', [
      rol,
      usuario,
      evento,
      hostname(),
      ipLocal()
    ])
    .catch(() =>
      pool
        .query('SELECT registrar_ingreso($1, $2, $3, $4)', [rol, usuario, evento, hostname()])
        .catch(() => {})
    )
}

// Para las funciones de administrador (Reportes, Actualizar escalafon): si no entro un
// administrador, no se hace nada aunque la pantalla lo pida
export function exigirAdministrador(): void {
  if (sesionActual?.rol !== 'admin') throw new Error('Solo el administrador puede hacer esto.')
}

// Administrador maestro (057): manejar administradores y Backup y restauracion. Se pregunta a la
// base cada vez, asi un cambio de tipo vale enseguida aunque la sesion ya estuviera abierta.
export async function exigirMaestro(): Promise<void> {
  exigirAdministrador()
  const { rows } = await pool.query<{ maestro: boolean }>(
    'SELECT administrador_es_maestro($1) AS maestro',
    [sesionActual?.id]
  )
  if (!rows[0]?.maestro) throw new Error('Solo el administrador maestro puede hacer esto.')
}

// Para lo mas delicado (encerar, frase de los respaldos): ademas de la sesion abierta, el maestro
// vuelve a escribir su clave. Los intentos fallidos cuentan como en el ingreso.
export async function confirmarClaveMaestro(clave: unknown): Promise<Sesion> {
  await exigirMaestro()
  const sesion = sesionActual
  const c = String(clave ?? '')
  if (!c || Buffer.byteLength(c, 'utf8') > 72) throw new Error('Escriba su clave.')
  const { rows } = await pool.query<{ id: number | null }>(
    'SELECT id FROM verificar_administrador($1, $2)',
    [sesion?.usuario ?? '', c]
  )
  if (!sesion || !rows[0]?.id || rows[0].id !== sesion.id) {
    throw new Error('La clave no es correcta.')
  }
  return sesion
}

// Tipo del administrador al entrar (057)
export async function esMaestro(id: number): Promise<boolean> {
  const { rows } = await pool.query<{ maestro: boolean }>(
    'SELECT administrador_es_maestro($1) AS maestro',
    [id]
  )
  return rows[0]?.maestro === true
}

// Para acciones que piden haber entrado a la app, con tecnico o administrador (agregar un tecnico
// nuevo al elegirlo en el selector, auditoria 2026-11-02, C3)
export function exigirSesion(): void {
  if (sesionActual === null) throw new Error('Entre a la app antes de hacer esta acción.')
  if (sesionActual.rol === 'usuario') throw new Error('Esta acción corresponde a TICs.')
}

function idTecnico(valor: unknown): number {
  const id = Number(valor)
  if (!Number.isInteger(id) || id <= 0) throw new Error('Elija su nombre.')
  return id
}

export function registrarIpcSesion(): void {
  manejar('sesion:obtener', (): Sesion | null => sesionActual)

  manejar('sesion:usuario', async (_e, cedula: unknown, clave: unknown): Promise<Sesion> => {
    const documento = String(cedula ?? '').trim()
    const secreto = String(clave ?? '')
    if (!/^\d{10}$/.test(documento) || !secreto || Buffer.byteLength(secreto, 'utf8') > 72) {
      throw new Error('Escriba su cédula de 10 dígitos y su clave.')
    }
    const disponible = await pool.query(
      "SELECT to_regprocedure('verificar_solicitante(text,text)') IS NOT NULL AS ok"
    )
    if (!disponible.rows[0]?.ok)
      throw new Error('El acceso de usuarios aún no está habilitado. Comuníquese con TICs.')
    const { rows } = await pool.query<{ id: number; nombre: string; clave_temporal: boolean }>(
      'SELECT * FROM verificar_solicitante($1, $2)',
      [documento, secreto]
    )
    if (!rows[0]?.id) {
      anotarIngreso('usuario', documento, 'FALLIDO')
      throw new Error('Cédula o clave incorrectas, o acceso no habilitado. Consulte a TICs.')
    }
    sesionActual = {
      rol: 'usuario',
      id: rows[0].id,
      cedula: documento,
      nombre: rows[0].nombre,
      claveTemporal: rows[0].clave_temporal
    }
    anotarIngreso('usuario', documento, 'ENTRADA')
    return sesionActual
  })

  // Tecnico (migracion 032): elige su nombre y entra con su clave. Si todavia no tiene clave
  // (primera vez, o el administrador se la restablecio), la pantalla le pide crearla.
  manejar(
    'sesion:estado-tecnico',
    async (_e, tecnicoId: unknown): Promise<{ tieneClave: boolean }> => {
      const id = idTecnico(tecnicoId)
      const { rows } = await pool.query<{ tiene_clave: boolean }>(
        'SELECT tiene_clave FROM usuarios_tecnicos() WHERE id = $1 AND activo',
        [id]
      )
      if (!rows[0]) throw new Error('Ese técnico ya no está activo.')
      return { tieneClave: rows[0].tiene_clave }
    }
  )

  manejar('sesion:tecnico', async (_e, tecnicoId: unknown, clave: unknown): Promise<Sesion> => {
    const id = idTecnico(tecnicoId)
    const { rows } = await pool.query<{
      id: number | null
      nombre: string | null
      sin_clave: boolean | null
      cedula: string | null
    }>(
      `SELECT id, nombre, sin_clave,
              (SELECT cedula FROM tecnicos WHERE id = $1) AS cedula
       FROM verificar_tecnico($1, $2)`,
      [id, String(clave ?? '')]
    )
    if (rows[0]?.sin_clave) throw new Error('Todavía no tiene clave: créela para entrar.')
    if (!rows[0]?.id) {
      anotarIngreso('tecnico', String(id), 'FALLIDO')
      throw new Error('La clave no es correcta.')
    }
    sesionActual = {
      rol: 'tecnico',
      id: rows[0].id,
      nombre: rows[0].nombre ?? '',
      cedula: rows[0].cedula ?? undefined
    }
    anotarIngreso('tecnico', sesionActual.nombre, 'ENTRADA')
    return sesionActual
  })

  // Primera vez (o clave restablecida): el tecnico crea su clave y entra
  manejar(
    'sesion:crear-clave-tecnico',
    async (_e, tecnicoId: unknown, clave: unknown): Promise<Sesion> => {
      const id = idTecnico(tecnicoId)
      await pool.query('SELECT crear_clave_tecnico($1, $2)', [id, String(clave ?? '')])
      const { rows } = await pool.query<{ nombres: string; cedula: string | null }>(
        'SELECT nombres, cedula FROM tecnicos WHERE id = $1',
        [id]
      )
      sesionActual = {
        rol: 'tecnico',
        id,
        nombre: rows[0]?.nombres ?? '',
        cedula: rows[0]?.cedula ?? undefined
      }
      anotarIngreso('tecnico', sesionActual.nombre, 'ENTRADA')
      return sesionActual
    }
  )

  // Administrador: usuario y clave, verificados en la base (la clave nunca sale de ahi)
  manejar('sesion:admin', async (_e, usuario: unknown, clave: unknown): Promise<Sesion> => {
    const u = String(usuario ?? '').trim()
    const c = String(clave ?? '')
    if (!u || !c) throw new Error('Escriba el usuario y la clave.')
    const { rows } = await pool.query<{
      id: number | null
      nombre: string | null
      clave_temporal: boolean | null
    }>('SELECT id, nombre, clave_temporal FROM verificar_administrador($1, $2)', [u, c])
    if (!rows[0]?.id) {
      anotarIngreso('admin', u.toLowerCase(), 'FALLIDO')
      throw new Error('Usuario o clave incorrectos.')
    }
    sesionActual = {
      rol: 'admin',
      id: rows[0].id,
      nombre: rows[0].nombre ?? u,
      usuario: u.toLowerCase(),
      claveTemporal: rows[0].clave_temporal === true,
      maestro: await esMaestro(rows[0].id)
    }
    anotarIngreso('admin', u.toLowerCase(), 'ENTRADA')
    return sesionActual
  })

  manejar('sesion:cerrar', (): void => {
    if (sesionActual) {
      anotarIngreso(sesionActual.rol, sesionActual.usuario ?? sesionActual.nombre, 'SALIDA')
    }
    sesionActual = null
  })

  // Cambiar la clave de quien entro. Administrador (018): devuelve el codigo de recuperacion nuevo,
  // que la pantalla muestra una sola vez. Tecnico (032): devuelve vacio (no tiene codigo).
  manejar('sesion:cambiar-clave', async (_e, actual: unknown, nueva: unknown): Promise<string> => {
    if (sesionActual?.rol === 'usuario') {
      const sesion = sesionActual
      if (
        Buffer.byteLength(String(actual ?? ''), 'utf8') > 72 ||
        Buffer.byteLength(String(nueva ?? ''), 'utf8') > 72
      ) {
        throw new Error('La clave admite hasta 72 bytes.')
      }
      const { rows } = await pool.query<{ ok: boolean }>(
        'SELECT cambiar_clave_solicitante($1, $2, $3) AS ok',
        [sesion.id, String(actual ?? ''), String(nueva ?? '')]
      )
      if (!rows[0]?.ok) throw new Error('La clave actual no es correcta.')
      if (sesionActual === sesion) sesionActual = { ...sesion, claveTemporal: false }
      return ''
    }
    exigirSesion()
    if (sesionActual?.rol === 'tecnico') {
      const { rows: filas } = await pool.query<{ ok: boolean }>(
        'SELECT cambiar_clave_tecnico($1, $2, $3) AS ok',
        [sesionActual.id, String(actual ?? ''), String(nueva ?? '')]
      )
      if (!filas[0]?.ok) throw new Error('La clave actual no es correcta.')
      return ''
    }
    exigirAdministrador()
    const { rows } = await pool.query<{ codigo: string | null }>(
      'SELECT cambiar_clave($1, $2, $3) AS codigo',
      [sesionActual?.usuario, String(actual ?? ''), String(nueva ?? '')]
    )
    if (!rows[0]?.codigo) throw new Error('La clave actual no es correcta.')
    if (sesionActual) sesionActual = { ...sesionActual, claveTemporal: false }
    return rows[0].codigo
  })

  // "¿Olvido su clave?": usuario + codigo de recuperacion + clave nueva, sin haber entrado.
  // Devuelve el codigo nuevo (el usado ya no sirve).
  manejar(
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
