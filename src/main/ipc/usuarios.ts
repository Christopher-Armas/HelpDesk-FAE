import { pool } from '../db'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, exigirMaestro, obtenerSesion } from '../sesion'
import type {
  RepartoTrabajo,
  TecnicoEliminado,
  UsuarioAdministrador,
  UsuarioTecnico
} from '../../shared/tipos'
import { repartoDeSesion } from '../repartoTrabajo'

// Pantalla "Usuarios y claves" (migracion 032): todo es solo para el administrador. Las claves
// nunca salen de la base: aqui solo se ve si hay clave, si esta bloqueado y el ultimo ingreso.
// Las claves temporales nuevas de un administrador se devuelven para mostrarlas una sola vez.
// Los administradores solo los maneja el administrador maestro (057); el normal no los ve.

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
      const maestro = await exigirMaestro().then(
        () => true,
        () => false
      )
      const [a, t, v, m, rt] = await Promise.all([
        maestro ? pool.query('SELECT * FROM usuarios_administradores()') : { rows: [] },
        pool.query('SELECT * FROM usuarios_tecnicos()'),
        // Cedula vinculada (056) y el correo de esa persona (045)
        pool.query<{ id: number; cedula: string | null; correo: string | null }>(
          'SELECT t.id, t.cedula, p.correo FROM tecnicos t LEFT JOIN personal p ON p.cedula = t.cedula'
        ),
        maestro
          ? pool.query<{ id: number }>('SELECT id FROM administradores_maestros() AS id')
          : { rows: [] as { id: number }[] },
        // Reparto de trabajo de cada cuenta (074)
        pool.query<{
          rol: string
          id: number
          reparto_id: number | null
          sigla: string | null
          del_escalafon: boolean
        }>('SELECT * FROM repartos_de_trabajo()')
      ])
      const reparto = (
        rol: string,
        cuenta: number
      ): Pick<UsuarioTecnico, 'repartoId' | 'reparto' | 'repartoDelEscalafon'> => {
        const f = rt.rows.find((x) => x.rol === rol && x.id === cuenta)
        return {
          repartoId: f?.reparto_id ?? null,
          reparto: f?.sigla ?? null,
          repartoDelEscalafon: f?.del_escalafon ?? false
        }
      }
      const maestros = new Set(m.rows.map((f) => f.id))
      const vinculo = new Map(v.rows.map((f) => [f.id, f]))
      return {
        administradores: a.rows.map((f) => ({
          id: f.id,
          usuario: f.usuario,
          nombre: f.nombre,
          activo: f.activo,
          bloqueado: f.bloqueado,
          claveTemporal: f.clave_temporal,
          ultimoIngreso: iso(f.ultimo_ingreso),
          maestro: maestros.has(f.id),
          ...reparto('admin', f.id)
        })),
        tecnicos: t.rows.map((f) => ({
          id: f.id,
          nombres: f.nombres,
          activo: f.activo,
          tieneClave: f.tiene_clave,
          bloqueado: f.bloqueado,
          ultimoIngreso: iso(f.ultimo_ingreso),
          cedula: vinculo.get(f.id)?.cedula ?? null,
          correo: vinculo.get(f.id)?.correo ?? null,
          ...reparto('tecnico', f.id)
        }))
      }
    }
  )

  // Reparto de trabajo (074): el de quien entro, para abrir las pantallas en su reparto
  manejar('sesion:reparto-trabajo', (): Promise<RepartoTrabajo | null> =>
    repartoDeSesion(obtenerSesion())
  )

  // Solo el maestro lo cambia; null: el tecnico vuelve al de su cedula, el administrador sin reparto
  manejar(
    'usuarios:cambiar-reparto-trabajo',
    async (_e, rol: unknown, cuenta: unknown, reparto: unknown): Promise<void> => {
      await exigirMaestro()
      if (rol !== 'tecnico' && rol !== 'admin') throw new Error('Tipo de cuenta no válido.')
      const nuevo = reparto == null ? null : id(reparto)
      await pool.query('SELECT cambiar_reparto_trabajo($1, $2, $3, $4)', [
        rol,
        id(cuenta),
        nuevo,
        obtenerSesion()?.id
      ])
    }
  )

  // Administradores: crear y restablecer devuelven la clave temporal nueva
  manejar(
    'usuarios:crear-admin',
    async (_e, usuario: unknown, nombre: unknown, maestro: unknown): Promise<string> => {
      await exigirMaestro()
      const u = String(usuario ?? '')
      // Se crea normal; si es maestro se le cambia el tipo en la misma transaccion
      const cliente = await pool.connect()
      try {
        await cliente.query('BEGIN')
        const { rows } = await cliente.query<{ clave: string }>(
          'SELECT crear_administrador($1, $2) AS clave',
          [u, String(nombre ?? '')]
        )
        if (maestro === true) {
          const nuevo = await cliente.query<{ id: number }>(
            'SELECT id FROM usuarios_administradores() WHERE usuario = lower(btrim($1))',
            [u]
          )
          await cliente.query('SELECT cambiar_tipo_administrador($1, true, $2)', [
            nuevo.rows[0]?.id,
            obtenerSesion()?.id
          ])
        }
        await cliente.query('COMMIT')
        return rows[0].clave
      } catch (err) {
        await cliente.query('ROLLBACK').catch(() => {})
        throw err
      } finally {
        cliente.release()
      }
    }
  )
  manejar('usuarios:tipo-admin', async (_e, admin: unknown, maestro: unknown): Promise<void> => {
    await exigirMaestro()
    await pool.query('SELECT cambiar_tipo_administrador($1, $2, $3)', [
      id(admin),
      maestro === true,
      obtenerSesion()?.id
    ])
  })
  manejar('usuarios:restablecer-admin', async (_e, admin: unknown): Promise<string> => {
    await exigirMaestro()
    const { rows } = await pool.query<{ clave: string }>(
      'SELECT restablecer_clave_administrador($1) AS clave',
      [id(admin)]
    )
    return rows[0].clave
  })
  manejar('usuarios:activar-admin', async (_e, admin: unknown, activo: unknown): Promise<void> => {
    await exigirMaestro()
    await pool.query('SELECT activar_administrador($1, $2, $3)', [
      id(admin),
      activo === true,
      obtenerSesion()?.id
    ])
  })
  manejar('usuarios:desbloquear-admin', async (_e, admin: unknown): Promise<void> => {
    await exigirMaestro()
    await pool.query('SELECT desbloquear_administrador($1)', [id(admin)])
  })

  // Tecnicos: restablecer borra la clave y el tecnico crea una nueva al entrar
  // Con la cedula (2026-11-27) queda vinculado a su ficha del escalafon en la misma transaccion:
  // si la cedula no sirve, no se crea a medias
  manejar(
    'usuarios:crear-tecnico',
    async (_e, nombres: unknown, cedula: unknown): Promise<number> => {
      exigirAdministrador()
      const texto = String(nombres ?? '').trim()
      if (!texto) throw new Error('Escriba el nombre del técnico.')
      const ci = String(cedula ?? '').trim()
      const cliente = await pool.connect()
      try {
        await cliente.query('BEGIN')
        const { rows } = await cliente.query<{ id: number }>('SELECT agregar_tecnico($1) AS id', [
          texto
        ])
        if (ci) await cliente.query('SELECT vincular_cedula_tecnico($1, $2)', [rows[0].id, ci])
        await cliente.query('COMMIT')
        return rows[0].id
      } catch (err) {
        await cliente.query('ROLLBACK').catch(() => {})
        throw err
      } finally {
        cliente.release()
      }
    }
  )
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
  // Eliminar dejando registro (070): solo el maestro; la base lo vuelve a revisar y no deja
  // eliminar a quien tiene tickets abiertos
  manejar(
    'usuarios:eliminar-tecnico',
    async (_e, tecnico: unknown, motivo: unknown): Promise<void> => {
      await exigirMaestro()
      const texto = String(motivo ?? '').trim()
      if (!texto) throw new Error('Escriba el motivo para eliminar al técnico.')
      await pool.query('SELECT eliminar_tecnico($1, $2, $3)', [
        id(tecnico),
        obtenerSesion()?.id,
        texto.slice(0, 300)
      ])
    }
  )
  manejar('usuarios:tecnicos-eliminados', async (): Promise<TecnicoEliminado[]> => {
    exigirAdministrador()
    const { rows } = await pool.query<{
      id: number
      nombres: string
      eliminado_en: Date
      eliminado_por: string | null
      motivo: string | null
      tickets: number
    }>('SELECT * FROM tecnicos_eliminados()')
    return rows.map((f) => ({
      id: f.id,
      nombres: f.nombres,
      eliminadoEn: f.eliminado_en.toISOString(),
      eliminadoPor: f.eliminado_por,
      motivo: f.motivo,
      tickets: f.tickets
    }))
  })
  manejar('usuarios:desbloquear-tecnico', async (_e, tecnico: unknown): Promise<void> => {
    exigirAdministrador()
    await pool.query('SELECT desbloquear_tecnico($1)', [id(tecnico)])
  })
}
