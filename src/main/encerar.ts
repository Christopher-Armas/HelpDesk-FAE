import { pool } from './db'
import { manejar } from './ipcSeguro'
import { exigirMaestro, obtenerSesion } from './sesion'
import { anotar } from './registroErrores'
import { esPcServidor, respaldoAhora } from './restaurar'
import type { EstadoEncerado, ResultadoEncerado } from '../shared/tipos'

// Encerar el sistema (061): deja en cero los tickets, los tecnicos y los informes tecnicos, y la
// numeracion vuelve a 001. Desde el 2026-11-30 (pedido de Christopher) no es solo para las pruebas:
// el administrador maestro lo usa cuando la oficina lo vea necesario, desde cualquier PC, y confirma
// con su clave (verificar_administrador cuenta los intentos fallidos y bloquea la cuenta como al
// entrar). En la PC servidor se saca un respaldo antes de borrar (si no sale, no se borra nada); en
// una PC cliente no se puede sacar, y la pantalla avisa que solo queda el respaldo automatico de la
// noche. Ya no hay bloqueo de "modo produccion": si una base quedo bloqueada (062), la clave del
// maestro la desbloquea al encerar.

async function estado(): Promise<EstadoEncerado> {
  const { rows } = await pool.query<{
    tickets: string
    tecnicos: string
    informes: string
    bloqueado: boolean
  }>('SELECT * FROM estado_encerado()')
  const f = rows[0]
  return {
    tickets: Number(f.tickets),
    tecnicos: Number(f.tecnicos),
    informes: Number(f.informes),
    bloqueado: f.bloqueado,
    enServidor: esPcServidor()
  }
}

export function registrarIpcEncerar(): void {
  manejar('encerar:estado', async (): Promise<EstadoEncerado> => {
    await exigirMaestro()
    return estado()
  })
  manejar('encerar:ejecutar', async (_e, clave: unknown): Promise<ResultadoEncerado> => {
    await exigirMaestro()
    const sesion = obtenerSesion()
    const c = String(clave ?? '')
    if (!c || Buffer.byteLength(c, 'utf8') > 72) throw new Error('Escriba su clave.')
    const { rows } = await pool.query<{ id: number | null }>(
      'SELECT id FROM verificar_administrador($1, $2)',
      [sesion?.usuario ?? '', c]
    )
    if (!sesion || !rows[0]?.id || rows[0].id !== sesion.id) {
      throw new Error('La clave no es correcta.')
    }
    // En la PC servidor, primero el respaldo: si no sale, no se borra nada
    const respaldo = esPcServidor() ? await respaldoAhora() : null
    if ((await estado()).bloqueado) {
      await pool.query('SELECT desbloquear_encerado($1)', [sesion.id])
    }
    await pool.query('SELECT encerar_sistema($1)', [sesion.id])
    anotar(
      'AVISO',
      'encerar',
      respaldo
        ? `Sistema encerado. Respaldo previo: ${respaldo}`
        : 'Sistema encerado desde una PC cliente, sin respaldo previo'
    )
    return { respaldo }
  })
}
