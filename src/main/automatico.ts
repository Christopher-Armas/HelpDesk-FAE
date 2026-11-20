import { hostname } from 'os'
import { archivarVencidos } from './datos/atencion'
import { pool } from './db'

// Cada cuanto se archivan los tickets vencidos (ademas de al abrir la app)
const REVISAR_MS = 2 * 60 * 1000

// Cada cuanto se borran los datos personales que ya no hace falta guardar (ademas de al abrir)
const DEPURAR_MS = 6 * 60 * 60 * 1000

// Tareas que hace el sistema solo, sin que el tecnico tenga que hacer nada:
// - archiva los tickets cuyo equipo cumplio el plazo en TICs sin solucion (migraciones 005 y 006);
// - borra lo vencido segun los plazos de configuracion: ingresos viejos, detalle de cargas viejas
//   del escalafon y cargas que nunca se aplicaron (migracion 023, LOPDP).
// Lo hace el proceso principal, asi no depende de que pantalla este abierta.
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
