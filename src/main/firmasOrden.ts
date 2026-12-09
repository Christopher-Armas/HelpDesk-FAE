import { pool } from './db'
import { manejar } from './ipcSeguro'
import { exigirAdministrador, exigirSesion } from './sesion'
import { validarCedula } from '../shared/cedula'
import type { FirmaInforme, FirmasOrden } from '../shared/tipos'

// Nombre y C.I. del supervisor y del jefe de departamento que salen en la orden de trabajo (059 y
// 060). Los escribe el administrador en Administracion del sistema > Firmas de la orden; en la hoja se
// pueden cambiar solo para esa impresion. Vacio, el recuadro queda para firmar a mano.

export async function leerFirmasOrden(): Promise<FirmasOrden> {
  const { rows } = await pool.query<{ clave: string; valor: string }>(
    `SELECT clave, valor FROM configuracion
     WHERE clave IN ('firma_supervisor', 'firma_jefe', 'firma_supervisor_ci', 'firma_jefe_ci')`
  )
  const valor = (clave: string): string => rows.find((f) => f.clave === clave)?.valor ?? ''
  return {
    supervisor: valor('firma_supervisor'),
    supervisorCi: valor('firma_supervisor_ci'),
    jefe: valor('firma_jefe'),
    jefeCi: valor('firma_jefe_ci')
  }
}

// Firma del informe tecnico (080): nombre, grado y cargo de quien firma. Sin la 080, vacia.
const CLAVES_INFORME = {
  nombre: 'informe_firma_nombre',
  grado: 'informe_firma_grado',
  cargo: 'informe_firma_cargo'
} as const

export async function leerFirmaInforme(): Promise<FirmaInforme> {
  const { rows } = await pool
    .query<{ clave: string; valor: string }>(
      'SELECT clave, valor FROM configuracion WHERE clave = ANY($1::text[])',
      [Object.values(CLAVES_INFORME)]
    )
    .catch(() => ({ rows: [] as { clave: string; valor: string }[] }))
  const valor = (clave: string): string => rows.find((f) => f.clave === clave)?.valor ?? ''
  return {
    nombre: valor(CLAVES_INFORME.nombre),
    grado: valor(CLAVES_INFORME.grado),
    cargo: valor(CLAVES_INFORME.cargo)
  }
}

export function registrarIpcFirmasOrden(): void {
  manejar('firmas:informe', (): Promise<FirmaInforme> => {
    exigirSesion()
    return leerFirmaInforme()
  })
  manejar('firmas:guardar-informe', async (_e, datos: unknown): Promise<FirmaInforme> => {
    exigirAdministrador()
    const d = (datos ?? {}) as Partial<FirmaInforme>
    const cliente = await pool.connect()
    try {
      await cliente.query('BEGIN')
      for (const campo of ['nombre', 'grado', 'cargo'] as const) {
        await cliente.query('SELECT guardar_firma_informe($1, $2)', [
          CLAVES_INFORME[campo],
          String(d[campo] ?? '').slice(0, 150)
        ])
      }
      await cliente.query('COMMIT')
    } catch (err) {
      await cliente.query('ROLLBACK').catch(() => {})
      throw err
    } finally {
      cliente.release()
    }
    return leerFirmaInforme()
  })
  manejar('firmas:obtener', (): Promise<FirmasOrden> => {
    exigirSesion()
    return leerFirmasOrden()
  })
  manejar(
    'firmas:guardar',
    async (_e, quien: unknown, nombre: unknown, cedula: unknown): Promise<FirmasOrden> => {
      exigirAdministrador()
      if (quien !== 'supervisor' && quien !== 'jefe') throw new Error('Elija qué firma guardar.')
      const ci = String(cedula ?? '').trim()
      // Cedula ecuatoriana valida (provincia y digito verificador), como en Altas; vacia la quita
      if (ci && !validarCedula(ci)) throw new Error('La cédula no es válida.')
      const clave = quien === 'supervisor' ? 'firma_supervisor' : 'firma_jefe'
      const nombreLimpio = String(nombre ?? '').slice(0, 200)
      const cliente = await pool.connect()
      try {
        await cliente.query('BEGIN')
        await cliente.query('SELECT guardar_firma_orden($1, $2)', [clave, nombreLimpio])
        // Sin nombre no queda cedula suelta
        await cliente.query('SELECT guardar_firma_orden($1, $2)', [
          `${clave}_ci`,
          nombreLimpio.trim() ? ci : ''
        ])
        await cliente.query('COMMIT')
      } catch (err) {
        await cliente.query('ROLLBACK').catch(() => {})
        throw err
      } finally {
        cliente.release()
      }
      return leerFirmasOrden()
    }
  )
}
