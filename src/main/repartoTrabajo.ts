import { pool } from './db'
import type { RepartoTrabajo, Sesion } from '../shared/tipos'

// Reparto de trabajo de cada cuenta (076, 2026-12-03). El tecnico solo ve y
// atiende los tickets de su reparto: aqui se recortan las listas y se rechazan las acciones sobre
// tickets de otro reparto, para todos los canales a la vez (ipcSeguro.ts). Los administradores no
// se limitan aqui: la pantalla abre en su reparto y pueden ver todos.

// Se lee una vez por sesion: si el maestro lo cambia, vale desde el proximo ingreso
const leidos = new WeakMap<Sesion, Promise<RepartoTrabajo | null>>()

export function repartoDeSesion(sesion: Sesion | null): Promise<RepartoTrabajo | null> {
  if (!sesion || sesion.rol === 'usuario') return Promise.resolve(null)
  let lectura = leidos.get(sesion)
  if (!lectura) {
    lectura = pool
      .query<RepartoTrabajo>('SELECT id, sigla FROM reparto_de_trabajo($1, $2)', [
        sesion.rol,
        sesion.id
      ])
      .then(({ rows }) => (rows[0] ? { id: rows[0].id, sigla: rows[0].sigla } : null))
    lectura.catch(() => leidos.delete(sesion))
    leidos.set(sesion, lectura)
  }
  return lectura
}

// Canales que devuelven tickets (listas con "sigla", o un objeto con "tickets")
const LISTAS = new Set([
  'atencion:bandeja',
  'avisos:listar',
  'consulta:recientes',
  'consulta:persona',
  'consulta:devueltos',
  'consulta:etapa',
  'bajas:listar',
  'reportes:tickets',
  'equipos:tickets'
])

// Canales que actuan sobre un ticket: su id es el primer dato
const POR_TICKET = new Set([
  'atencion:historial',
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
  'bajas:anular',
  'hoja-orden:guardar'
])

const SIN_REPARTO =
  'Su cuenta no tiene reparto de trabajo. Pida al administrador maestro que se lo asigne en Usuarios y claves.'

// Antes de atender el pedido: el tecnico solo actua sobre tickets de su reparto
export async function revisarAmbito(
  canal: string,
  datos: unknown[],
  sesion: Sesion | null
): Promise<void> {
  if (sesion?.rol !== 'tecnico') return
  const ids = POR_TICKET.has(canal)
    ? [datos[0]]
    : canal === 'reportes:ordenes' && Array.isArray(datos[0])
      ? datos[0]
      : []
  if (ids.length === 0) return
  const reparto = await repartoDeSesion(sesion)
  if (!reparto) throw new Error(SIN_REPARTO)
  const numeros = ids.map(Number).filter((n) => Number.isInteger(n))
  const { rows } = await pool.query<{ ajenos: number }>(
    'SELECT count(*)::int AS ajenos FROM tickets WHERE id = ANY($1::int[]) AND reparto_id IS DISTINCT FROM $2',
    [numeros, reparto.id]
  )
  if (rows[0].ajenos > 0) {
    throw new Error(`Ese ticket es de otro reparto. Usted trabaja en ${reparto.sigla}.`)
  }
}

// Despues: al tecnico se le quitan de las listas los tickets de otros repartos
export async function recortarAmbito<T>(
  canal: string,
  resultado: T,
  sesion: Sesion | null
): Promise<T> {
  if (sesion?.rol !== 'tecnico' || !LISTAS.has(canal)) return resultado
  const reparto = await repartoDeSesion(sesion)
  const propio = (x: unknown): boolean =>
    !!reparto && (x as { sigla?: unknown })?.sigla === reparto.sigla
  if (Array.isArray(resultado)) return resultado.filter(propio) as T
  const conTickets = resultado as { tickets?: unknown }
  if (conTickets && Array.isArray(conTickets.tickets)) {
    return { ...conTickets, tickets: conTickets.tickets.filter(propio) } as T
  }
  return resultado
}
