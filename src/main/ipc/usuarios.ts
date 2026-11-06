import { pool } from '../db'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, obtenerSesion } from '../sesion'
import type { UsuarioAdministrador, UsuarioTecnico } from '../../shared/tipos'

// Pantalla "Usuarios y claves" (migración 032): todo es solo para el administrador. Las claves
// nunca salen de la base: aquí solo se ve si hay clave, si está bloqueado y el último ingreso.
// Las claves temporales nuevas de un administrador se devuelven para mostrarlas una sola vez.

const iso = (fecha: Date | null): string | null => (fecha ? fecha.toISOString() : null)

function id(valor: unknown): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error('Falta el usuario.')
  return n
}

export function registrarIpcUsuarios(): void {
  manejar(
    'usuarios:listar',
    async (): Promise<{ administradores: UsuarioAdministrador[]; tecnicos: UsuarioTecnico[] }> => {
      exigirAdministrador()
      const [a, t] = await Promise.all([
        pool.query('SELECT * FROM usuarios_administradores()'),
        pool.query('SELECT * FROM usuarios_tecnicos()')
      ])
      return {
        administradores: a.rows.map((f) => ({
          id: f.id,
          usuario: f.usuario,
          nombre: f.nombre,
          activo: f.activo,
          bloqueado: f.bloqueado,
          claveTemporal: f.clave_temporal,
          ultimoIngreso: iso(f.ultimo_ingreso)
        })),
        tecnicos: t.rows.map((f) => ({
          id: f.id,
          nombres: f.nombres,
          activo: f.activo,
          tieneClave: f.tiene_clave,
          bloqueado: f.bloqueado,
          ultimoIngreso: iso(f.ultimo_ingreso)
        }))
      }
    }
  )

  // Administradores: crear y restablecer devuelven la clave temporal nueva
  manejar(
    'usuarios:crear-admin',
    async (_e, usuario: unknown, nombre: unknown): Promise<string> => {
      exigirAdministrador()
      const { rows } = await pool.query<{ clave: string }>(
        'SELECT crear_administrador($1, $2) AS clave',
        [String(usuario ?? ''), String(nombre ?? '')]
      )
      return rows[0].clave
    }
  )
  manejar('usuarios:restablecer-admin', async (_e, admin: unknown): Promise<string> => {
    exigirAdministrador()
    const { rows } = await pool.query<{ clave: string }>(
      'SELECT restablecer_clave_administrador($1) AS clave',
      [id(admin)]
    )
    return rows[0].clave
  })
  manejar('usuarios:activar-admin', async (_e, admin: unknown, activo: unknown): Promise<void> => {
    exigirAdministrador()
    await pool.query('SELECT activar_administrador($1, $2, $3)', [
      id(admin),
      activo === true,
      obtenerSesion()?.id
    ])
  })
  manejar('usuarios:desbloquear-admin', async (_e, admin: unknown): Promise<void> => {
    exigirAdministrador()
    await pool.query('SELECT desbloquear_administrador($1)', [id(admin)])
  })

  // Técnicos: restablecer borra la clave y el técnico crea una nueva al entrar
  manejar('usuarios:crear-tecnico', async (_e, nombres: unknown): Promise<number> => {
    exigirAdministrador()
    const texto = String(nombres ?? '').trim()
    if (!texto) throw new Error('Escriba el nombre del técnico.')
    const { rows } = await pool.query<{ id: number }>('SELECT agregar_tecnico($1) AS id', [texto])
    return rows[0].id
  })
  manejar('usuarios:restablecer-tecnico', async (_e, tecnico: unknown): Promise<void> => {
    exigirAdministrador()
    await pool.query('SELECT restablecer_clave_tecnico($1)', [id(tecnico)])
  })
  manejar(
    'usuarios:activar-tecnico',
    async (_e, tecnico: unknown, activo: unknown): Promise<void> => {
      exigirAdministrador()
      await pool.query('SELECT activar_tecnico($1, $2)', [id(tecnico), activo === true])
    }
  )
  manejar('usuarios:desbloquear-tecnico', async (_e, tecnico: unknown): Promise<void> => {
    exigirAdministrador()
    await pool.query('SELECT desbloquear_tecnico($1)', [id(tecnico)])
  })
}
