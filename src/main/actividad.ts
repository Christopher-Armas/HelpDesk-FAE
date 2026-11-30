import { hostname } from 'os'
import { pool } from './db'
import { exigirMaestro, obtenerSesion } from './sesion'
import { numeroDelTicket } from '../shared/nombres'
import { manejar } from './ipcSeguro'
import type { EntradaActividad, Sesion } from '../shared/tipos'

// Registro de actividad (058): cada pedido que cambia datos, descarga informacion o toca la
// seguridad queda anotado con quien estaba conectado, la PC y la hora. Lo llama ipcSeguro.ts
// despues de que la accion salio bien. Las consultas (listar, buscar, ver) no se anotan.
// Si no se puede anotar (por ejemplo, sin conexion), la accion ya hecha no se deshace.

// Canal y lo que se anota. "ticket": el primer dato es el id del ticket; "tecnico" o "admin": el
// id de la cuenta; "texto": el primer dato ya es el nombre o el usuario.
type Detalle = 'ticket' | 'tecnico' | 'admin' | 'texto' | 'registrado'
const ACCIONES: Record<string, [string, Detalle?]> = {
  'tickets:registrar': ['Registró un ticket', 'registrado'],
  'atencion:tomar': ['Empezó a atender un ticket', 'ticket'],
  'atencion:solucionar': ['Solucionó un ticket', 'ticket'],
  'atencion:espera': ['Puso un ticket en espera', 'ticket'],
  'atencion:retomar': ['Retomó un ticket en espera', 'ticket'],
  'atencion:reabrir': ['Reabrió un ticket', 'ticket'],
  'atencion:devuelto': ['Marcó el equipo como devuelto', 'ticket'],
  'atencion:archivar': ['Archivó los tickets vencidos'],
  'bajas:anular': ['Anuló un ticket', 'ticket'],
  'modificacion:corregir': ['Corrigió el trabajo realizado', 'ticket'],
  'modificacion:categoria': ['Cambió la categoría', 'ticket'],
  'modificacion:guardar-abierto': ['Modificó un ticket abierto', 'ticket'],
  'modificacion:reactivar': ['Reactivó un ticket', 'ticket'],
  'personal:actualizar': ['Actualizó datos de una persona'],
  'personal:correo': ['Cambió el correo de una persona'],
  'equipos:registrar': ['Registró un equipo nuevo'],
  'equipos:asignar': ['Asignó un equipo'],
  'equipos:aplicar': ['Cargó el inventario de equipos'],
  'equipos:descartar': ['Descartó una carga de inventario'],
  'panel-equipos:ingresar': ['Ingresó un equipo en el panel'],
  'panel-equipos:editar': ['Corrigió la ficha de un equipo'],
  'panel-equipos:mover': ['Movió un equipo'],
  'panel-equipos:agregar-ubicacion': ['Agregó una ubicación'],
  'panel-equipos:acta': ['Imprimió un acta de entrega'],
  'panel-equipos:excel': ['Descargó el Excel de equipos'],
  'rastreo:completar': ['Completó datos de equipos'],
  'rastreo:completar-persona': ['Completó datos de equipos de una persona'],
  'rastreo:reemplazar': ['Reemplazó un equipo'],
  'escalafon:aplicar': ['Aplicó una carga del escalafón'],
  'escalafon:descartar': ['Descartó una carga del escalafón'],
  'directorias:agregar': ['Agregó una directoría', 'texto'],
  'secciones:agregar': ['Agregó una sección'],
  'subsecciones:agregar': ['Agregó una subsección'],
  'tecnicos:agregar': ['Agregó un técnico', 'texto'],
  'usuarios:crear-tecnico': ['Creó un técnico', 'texto'],
  'usuarios:restablecer-tecnico': ['Restableció la clave de un técnico', 'tecnico'],
  'usuarios:desbloquear-tecnico': ['Desbloqueó a un técnico', 'tecnico'],
  'usuarios:activar-tecnico': ['Activó o desactivó a un técnico', 'tecnico'],
  'usuarios:cedula-tecnico': ['Vinculó la cédula de un técnico', 'tecnico'],
  'usuarios:crear-admin': ['Creó un administrador', 'texto'],
  'usuarios:restablecer-admin': ['Restableció la clave de un administrador', 'admin'],
  'usuarios:desbloquear-admin': ['Desbloqueó a un administrador', 'admin'],
  'usuarios:activar-admin': ['Activó o desactivó a un administrador', 'admin'],
  'usuarios:tipo-admin': ['Cambió el tipo de un administrador', 'admin'],
  'usuarios:habilitar-solicitante': ['Habilitó a un usuario solicitante'],
  'usuarios:habilitar-lote': ['Habilitó usuarios solicitantes por grupo'],
  'usuarios:activar-solicitante': ['Activó o desactivó a un usuario solicitante'],
  'sesion:cambiar-clave': ['Cambió su clave'],
  'solicitudes:registrar': ['Registró una solicitud (portal)'],
  'reportes:excel': ['Descargó un reporte en Excel'],
  'reportes:pdf': ['Descargó un reporte en PDF'],
  'reportes:informe': ['Descargó un informe'],
  'reportes:informe-tecnico': ['Descargó un informe técnico'],
  'reportes:ordenes': ['Imprimió órdenes de trabajo'],
  'reportes:equipos': ['Descargó un reporte de equipos'],
  'respaldo:usb': ['Sacó el backup externo'],
  'restaurar:abrir': ['Abrió Restaurar sistema'],
  'firmas:guardar': ['Cambió una firma de la orden de trabajo', 'texto'],
  'encerar:ejecutar': ['Enceró el sistema (borró tickets, técnicos e informes de prueba)'],
  'encerar:bloquear': ['Bloqueó encerar: empezó el uso real'],
  'encerar:desbloquear': ['Desbloqueó encerar con su clave'],
  'inicio-servidor:activar': ['Activó la conexión automática'],
  'inicio-servidor:desactivar': ['Desactivó la conexión automática']
}

function quien(s: Sesion): string {
  if (s.rol === 'admin') return s.usuario ?? s.nombre
  if (s.rol === 'usuario') return s.cedula ?? s.nombre
  return s.nombre
}

async function detalleDe(
  tipo: Detalle | undefined,
  datos: unknown[],
  resultado: unknown
): Promise<string | null> {
  const id = Number(datos[0])
  if (tipo === 'texto') return String(datos[0] ?? '').slice(0, 150) || null
  if (tipo === 'registrado') {
    const r = resultado as { numero?: number; anio?: number; sigla?: string } | null
    return r?.numero && r.anio
      ? `Ticket ${numeroDelTicket({ numero: r.numero, anio: r.anio, sigla: r.sigla })}`
      : null
  }
  if (!Number.isInteger(id) || id <= 0) return null
  if (tipo === 'ticket') {
    const { rows } = await pool.query<{ numero: number; anio: number; sigla: string }>(
      `SELECT numero, anio, (SELECT nombre FROM repartos WHERE id = reparto_id) AS sigla
       FROM tickets WHERE id = $1`,
      [id]
    )
    return rows[0] ? `Ticket ${numeroDelTicket(rows[0])}` : null
  }
  if (tipo === 'tecnico') {
    const { rows } = await pool.query<{ nombres: string }>(
      'SELECT nombres FROM tecnicos WHERE id = $1',
      [id]
    )
    return rows[0]?.nombres ?? null
  }
  if (tipo === 'admin') {
    const { rows } = await pool.query<{ usuario: string }>(
      'SELECT usuario FROM usuarios_administradores() WHERE id = $1',
      [id]
    )
    return rows[0]?.usuario ?? null
  }
  return null
}

export async function registrarActividad(
  canal: string,
  datos: unknown[],
  resultado: unknown
): Promise<void> {
  const accion = ACCIONES[canal]
  const sesion = obtenerSesion()
  if (!accion || !sesion) return
  try {
    const detalle = await detalleDe(accion[1], datos, resultado).catch(() => null)
    await pool.query('SELECT registrar_actividad($1, $2, $3, $4, $5)', [
      sesion.rol,
      quien(sesion),
      hostname(),
      accion[0],
      detalle
    ])
  } catch {
    // Sin la 058 o sin conexion: no se anota, la accion ya se hizo
  }
}

// Pantalla "Registro de actividad": solo el administrador maestro. Fechas AAAA-MM-DD.
export function registrarIpcActividad(): void {
  manejar(
    'actividad:listar',
    async (_e, desde: unknown, hasta: unknown, texto: unknown): Promise<EntradaActividad[]> => {
      await exigirMaestro()
      const fecha = (v: unknown): string => {
        const t = String(v ?? '')
        if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) throw new Error('Elija las fechas.')
        return t
      }
      const { rows } = await pool.query<{
        fecha: Date
        rol: Sesion['rol']
        usuario: string
        pc: string | null
        accion: string
        detalle: string | null
      }>('SELECT * FROM ver_actividad($1, $2, $3, 1000)', [
        fecha(desde),
        fecha(hasta),
        String(texto ?? '').slice(0, 100)
      ])
      return rows.map((f) => ({ ...f, fecha: f.fecha.toISOString() }))
    }
  )
}
