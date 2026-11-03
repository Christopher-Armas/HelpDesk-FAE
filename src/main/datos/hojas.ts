import { pool } from '../db'
import type { HojaFirmada, Notificacion } from '../../shared/tipos'

// Hoja de trabajo firmada (migración 027): datos para mostrar, sin el archivo. null si no hay.
export async function infoHoja(ticket: number): Promise<HojaFirmada | null> {
  const { rows } = await pool.query(
    `SELECT nombre, firmas, subido_en, subido_por, tipo, formato FROM hojas_firmadas
     WHERE ticket_id = $1`,
    [ticket]
  )
  const f = rows[0]
  return f
    ? {
        nombre: f.nombre,
        firmas: f.firmas,
        subidoEn: f.subido_en.toISOString(),
        subidoPor: f.subido_por,
        tipo: f.tipo,
        formato: f.formato
      }
    : null
}

// El PDF firmado, para abrirlo
export async function archivoHoja(
  ticket: number
): Promise<{ nombre: string; datos: Buffer } | null> {
  const { rows } = await pool.query<{ nombre: string; archivo: Buffer }>(
    'SELECT nombre, archivo, formato FROM hojas_firmadas WHERE ticket_id = $1',
    [ticket]
  )
  return rows[0] ? { nombre: rows[0].nombre, datos: rows[0].archivo } : null
}

// Guarda (o reemplaza) la hoja firmada. La base revisa el estado del ticket, que sea PDF, el
// tamaño y que tenga al menos una firma.
export async function adjuntarHoja(
  ticket: number,
  nombre: string,
  datos: Buffer,
  firmas: number,
  subidoPor: string,
  pc: string,
  tipo: 'ELECTRONICA' | 'MANUSCRITA',
  formato: 'pdf' | 'jpg' | 'png'
): Promise<void> {
  await pool.query('SELECT adjuntar_hoja_firmada($1, $2, $3, $4, $5, $6, $7, $8)', [
    ticket,
    nombre,
    datos,
    firmas,
    subidoPor,
    pc,
    tipo,
    formato
  ])
}

// Avisos por correo de un ticket, del más viejo al más nuevo
export async function notificacionesDe(ticket: number): Promise<Notificacion[]> {
  const { rows } = await pool.query(
    `SELECT motivo, estado, para, creado_en, enviado_en, enviado_por FROM notificaciones
     WHERE ticket_id = $1 ORDER BY id`,
    [ticket]
  )
  return rows.map((f) => ({
    motivo: f.motivo,
    estado: f.estado,
    para: f.para,
    creadoEn: f.creado_en.toISOString(),
    enviadoEn: f.enviado_en ? f.enviado_en.toISOString() : null,
    enviadoPor: f.enviado_por
  }))
}

// El aviso de "solucionado" lo envió el técnico desde su correo ("Preparar correo", 028)
export async function marcarAvisoEnviado(ticket: number, para: string, por: string): Promise<void> {
  await pool.query("SELECT marcar_aviso_enviado($1, 'SOLUCIONADO', $2, $3)", [ticket, para, por])
}

// Correo registrado de la persona, o null
export async function correoDe(cedula: string): Promise<string | null> {
  const { rows } = await pool.query<{ correo: string | null }>(
    'SELECT correo FROM personal WHERE cedula = $1',
    [cedula]
  )
  return rows[0]?.correo ?? null
}
