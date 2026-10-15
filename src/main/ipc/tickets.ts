import { ipcMain } from 'electron'
import { pool } from '../db'
import type { Persona, TicketRegistrado } from '../../preload/index.d'

// Celular 09 + 8 dígitos, o fijo 0X + 7 dígitos (igual que el CHECK de la tabla tickets)
const TELEFONO_VALIDO = /^(09\d{8}|0[2-7]\d{7})$/

// Busca al solicitante en el escalafón. Un teléfono con formato inválido se trata como vacío.
async function buscarPersona(cedula: string): Promise<Persona | null> {
  const { rows } = await pool.query<Persona>(
    `SELECT p.cedula, p.nombres, g.nombre AS grado, r.nombre AS reparto, p.telefono
     FROM personal p
     JOIN grados g   ON g.id = p.grado_id
     JOIN repartos r ON r.id = p.reparto_id
     WHERE p.cedula = $1`,
    [cedula]
  )
  const persona = rows[0]
  if (!persona) return null
  if (persona.telefono && !TELEFONO_VALIDO.test(persona.telefono)) persona.telefono = null
  return persona
}

// Guarda el ticket; la base pone el número, el estado PENDIENTE y la fecha y hora.
// Si el escalafón no tenía un teléfono válido, se completa con el que se registró.
async function registrarTicket(
  cedula: string,
  telefono: string,
  descripcion: string
): Promise<TicketRegistrado> {
  const texto = descripcion.trim()
  if (!/^\d{10}$/.test(cedula)) throw new Error('La cédula debe tener 10 dígitos.')
  if (!TELEFONO_VALIDO.test(telefono)) throw new Error('El teléfono no es válido.')
  if (!texto) throw new Error('La descripción no puede estar vacía.')

  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const { rows } = await cliente.query<{ id: number; creado_en: Date }>(
      `INSERT INTO tickets (cedula, telefono, descripcion) VALUES ($1, $2, $3)
       RETURNING id, creado_en`,
      [cedula, telefono, texto]
    )
    await cliente.query(
      `UPDATE personal SET telefono = $2
       WHERE cedula = $1 AND (telefono IS NULL OR telefono !~ '^(09[0-9]{8}|0[2-7][0-9]{7})$')`,
      [cedula, telefono]
    )
    await cliente.query('COMMIT')
    return { id: rows[0].id, creadoEn: rows[0].creado_en.toISOString() }
  } catch (error) {
    await cliente.query('ROLLBACK')
    throw error
  } finally {
    cliente.release()
  }
}

export function registrarIpcTickets(): void {
  ipcMain.handle('personal:buscar', (_, cedula: string) => buscarPersona(cedula))
  ipcMain.handle('tickets:registrar', (_, cedula: string, telefono: string, descripcion: string) =>
    registrarTicket(cedula, telefono, descripcion)
  )
}
