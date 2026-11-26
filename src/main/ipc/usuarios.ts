import { pool } from '../db'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, obtenerSesion } from '../sesion'
import type { UsuarioAdministrador, UsuarioTecnico } from '../../shared/tipos'

// Pantalla "Usuarios y claves" (migracion 032): todo es solo para el administrador. Las claves
// nunca salen de la base: aqui solo se ve si hay clave, si esta bloqueado y el ultimo ingreso.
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
      const [a, t, v] = await Promise.all([
        pool.query('SELECT * FROM usuarios_administradores()'),
        pool.query('SELECT * FROM usuarios_tecnicos()'),
        // Cedula vinculada (056) y el correo de esa persona (045)
        pool.query<{ id: number; cedula: string | null; correo: string | null }>(
          'SELECT t.id, t.cedula, p.correo FROM tecnicos t LEFT JOIN personal p ON p.cedula = t.cedula'
        )
      ])
      const vinculo = new Map(v.rows.map((f) => [f.id, f]))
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
          ultimoIngreso: iso(f.ultimo_ingreso),
          cedula: vinculo.get(f.id)?.cedula ?? null,
          correo: vinculo.get(f.id)?.correo ?? null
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

  // Tecnicos: restablecer borra la clave y el tecnico crea una nueva al entrar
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
  // Vincular (o con vacio, desvincular) la cedula del escalafon de un tecnico (056)
  manejar(
    'usuarios:cedula-tecnico',
    async (_e, tecnico: unknown, cedula: unknown): Promise<void> => {
      exigirAdministrador()
      const c = String(cedula ?? '').trim()
      if (c && !/^\d{10}$/.test(c)) throw new Error('La cédula debe tener 10 dígitos.')
      await pool.query('SELECT vincular_cedula_tecnico($1, $2)', [id(tecnico), c])
    }
  )
  manejar('usuarios:desbloquear-tecnico', async (_e, tecnico: unknown): Promise<void> => {
    exigirAdministrador()
    await pool.query('SELECT desbloquear_tecnico($1)', [id(tecnico)])
  })
}
