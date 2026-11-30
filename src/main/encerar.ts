import { pool } from './db'
import { manejar } from './ipcSeguro'
import { exigirMaestro, obtenerSesion } from './sesion'
import { anotar } from './registroErrores'
import { esPcServidor, respaldoAhora } from './restaurar'
import type { EstadoEncerado } from '../shared/tipos'

// Encerar el sistema (061): deja en cero los tickets, tecnicos e informes de prueba antes del uso
// real. Solo el administrador maestro, en la PC servidor, con un respaldo recien sacado y la palabra
// ENCERAR escrita. Despues del primer uso real se bloquea; el maestro lo desbloquea con su clave
// (062).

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
  manejar('encerar:ejecutar', async (_e, palabra: unknown): Promise<string> => {
    await exigirMaestro()
    if (palabra !== 'BORRAR') throw new Error('Escriba BORRAR para confirmar.')
    if (!esPcServidor())
      throw new Error('Reiniciar la base de pruebas solo se puede en la PC servidor.')
    if ((await estado()).bloqueado) {
      throw new Error('El sistema ya está en uso real: encerar está bloqueado.')
    }
    // Primero el respaldo: si no sale, no se borra nada
    const respaldo = await respaldoAhora()
    await pool.query('SELECT encerar_sistema($1)', [obtenerSesion()?.id])
    anotar('AVISO', 'encerar', `Sistema encerado. Respaldo previo: ${respaldo}`)
    return respaldo
  })
  // Volver a habilitarlo: el maestro conectado escribe su clave. verificar_administrador cuenta
  // los intentos fallidos y bloquea la cuenta como al entrar.
  manejar('encerar:desbloquear', async (_e, clave: unknown): Promise<EstadoEncerado> => {
    await exigirMaestro()
    const sesion = obtenerSesion()
    const c = String(clave ?? '')
    if (!c || Buffer.byteLength(c, 'utf8') > 72) throw new Error('Escriba su clave.')
    const { rows } = await pool.query<{ id: number | null }>(
      'SELECT id FROM verificar_administrador($1, $2)',
      [sesion?.usuario ?? '', c]
    )
    if (!rows[0]?.id || rows[0].id !== sesion?.id) throw new Error('La clave no es correcta.')
    await pool.query('SELECT desbloquear_encerado($1)', [sesion.id])
    return estado()
  })
  manejar('encerar:bloquear', async (): Promise<EstadoEncerado> => {
    await exigirMaestro()
    await pool.query('SELECT bloquear_encerado($1)', [obtenerSesion()?.id])
    return estado()
  })
}
