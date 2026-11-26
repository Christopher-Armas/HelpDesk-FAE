import { pool } from './db'
import { manejar } from './ipcSeguro'
import { exigirAdministrador, exigirSesion } from './sesion'
import type { FirmasOrden } from '../shared/tipos'

// Nombres del supervisor y del jefe de departamento que salen en la orden de trabajo (059). Los
// escribe el administrador en Actualizar la base > Firmas de la orden; vacio, el recuadro queda
// para escribir a mano.

export async function leerFirmasOrden(): Promise<FirmasOrden> {
  const { rows } = await pool.query<{ clave: string; valor: string }>(
    "SELECT clave, valor FROM configuracion WHERE clave IN ('firma_supervisor', 'firma_jefe')"
  )
  const valor = (clave: string): string => rows.find((f) => f.clave === clave)?.valor ?? ''
  return { supervisor: valor('firma_supervisor'), jefe: valor('firma_jefe') }
}

export function registrarIpcFirmasOrden(): void {
  manejar('firmas:obtener', (): Promise<FirmasOrden> => {
    exigirSesion()
    return leerFirmasOrden()
  })
  manejar('firmas:guardar', async (_e, quien: unknown, nombre: unknown): Promise<FirmasOrden> => {
    exigirAdministrador()
    if (quien !== 'supervisor' && quien !== 'jefe') throw new Error('Elija qué firma guardar.')
    await pool.query('SELECT guardar_firma_orden($1, $2)', [
      quien === 'supervisor' ? 'firma_supervisor' : 'firma_jefe',
      String(nombre ?? '').slice(0, 200)
    ])
    return leerFirmasOrden()
  })
}
