import { hostname } from 'os'
import { archivarVencidos } from './datos/atencion'
import { pool } from './db'

// Cada cuánto se archivan los tickets vencidos (además de al abrir la app)
const REVISAR_MS = 2 * 60 * 1000

// Cada cuánto se borran los datos personales que ya no hace falta guardar (además de al abrir)
const DEPURAR_MS = 6 * 60 * 60 * 1000

// Tareas que hace el sistema solo, sin que el técnico tenga que hacer nada:
// - archiva los tickets cuyo equipo cumplió el plazo en TICs sin solución (migraciones 005 y 006);
// - borra lo vencido según los plazos de configuracion: ingresos viejos, detalle de cargas viejas
//   del escalafón y cargas que nunca se aplicaron (migración 023, LOPDP).
// Lo hace el proceso principal, así no depende de qué pantalla esté abierta.
// Los avisos se ven en la campana del HelpDesk (CampanaAvisos.tsx).
export function iniciarTareasAutomaticas(): void {
  const revisar = (): void => {
    archivarVencidos(hostname()).catch(() => 0)
  }
  revisar()
  setInterval(revisar, REVISAR_MS)

  const depurar = (): void => {
    pool.query('SELECT depurar_datos_vencidos()').catch(() => {})
  }
  depurar()
  setInterval(depurar, DEPURAR_MS)
}
