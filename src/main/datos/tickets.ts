import { pool } from '../db'
import type { Categoria, TicketRegistrado } from '../../shared/tipos'

// Aparta el número del ticket al presionar "Generar ticket" (migración 003).
// Nunca se repite, aunque varias PCs generen a la vez.
export async function reservarNumero(pc: string): Promise<number> {
  const { rows } = await pool.query<{ numero: number }>(
    'SELECT reservar_numero_ticket($1) AS numero',
    [pc]
  )
  return rows[0].numero
}

// Registra el ticket con el número reservado. La base pone el estado PENDIENTE y la fecha y hora,
// escribe el historial y completa el teléfono del escalafón si no tenía uno válido.
// La categoría no va aquí: la elige el técnico al solucionar (migración 002).
// Si la persona deja el equipo en TICs, empieza el plazo de 7 días (migración 006).
export async function guardarTicket(
  numero: number,
  cedula: string,
  telefono: string,
  descripcion: string,
  pc: string,
  equipoEnTics: boolean
): Promise<TicketRegistrado> {
  const { rows } = await pool.query<{ numero: number; creado: Date }>(
    'SELECT numero, creado FROM registrar_ticket($1, $2, $3, $4, $5, $6)',
    [numero, cedula, telefono, descripcion, pc, equipoEnTics]
  )
  return { id: rows[0].numero, creadoEn: rows[0].creado.toISOString() }
}

// Categorías activas, para que el técnico elija una al solucionar
export async function listarCategorias(): Promise<Categoria[]> {
  const { rows } = await pool.query<Categoria>(
    'SELECT id, nombre FROM categorias WHERE activa ORDER BY id'
  )
  return rows
}
