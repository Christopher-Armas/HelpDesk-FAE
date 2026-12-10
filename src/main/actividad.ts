import { hostname } from 'os'
import { ipLocal } from './ipLocal'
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
// Desde el 2026-11-30 (especificacion UX) tambien sobre que equipo o persona: "equipo": el primer
// dato es el id del equipo; "equipoPersona": el id del equipo y la cedula; "equipoMovido": el id del
// equipo y el tercer dato, el custodio nuevo; "equipoNuevo": el resultado es el equipo; "persona":
// el primer dato es la cedula.
type Detalle =
  | 'ticket'
  | 'tecnico'
  | 'admin'
  | 'texto'
  | 'registrado'
  | 'equipo'
  | 'equipoPersona'
  | 'equipoMovido'
  | 'equipoNuevo'
  | 'persona'
  | 'segundo'
  | 'pc'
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
  'personal:actualizar': ['Actualizó datos de una persona', 'persona'],
  'personal:correo': ['Cambió el correo de una persona', 'persona'],
  'equipos:registrar': ['Registró un equipo nuevo', 'equipoNuevo'],
  'equipos:asignar': ['Asignó un equipo', 'equipoPersona'],
  'equipos:aplicar': ['Cargó el inventario de equipos'],
  'equipos:plantilla': ['Descargó la plantilla del parque informático'],
  'equipos:crear-reparto': ['Creó un reparto', 'texto'],
  'equipos:descartar': ['Descartó una carga de inventario'],
  'panel-equipos:ingresar': ['Ingresó un equipo en el panel', 'equipoNuevo'],
  'panel-equipos:editar': ['Corrigió la ficha de un equipo', 'equipo'],
  'panel-equipos:mover': ['Movió un equipo', 'equipoMovido'],
  'panel-equipos:eliminar': ['Eliminó un equipo del parque informático'],
  'hoja-orden:guardar': ['Guardó los datos escritos en la hoja de trabajo'],
  'firmas:guardar-informe': ['Guardó la firma del informe técnico'],
  'panel-equipos:agregar-ubicacion': ['Agregó una ubicación'],
  'panel-equipos:acta': ['Imprimió un acta de entrega'],
  'panel-equipos:excel': ['Descargó el Excel de equipos'],
  'rastreo:completar': ['Completó datos de equipos'],
  'rastreo:completar-persona': ['Completó datos de equipos de una persona', 'persona'],
  'rastreo:reemplazar': ['Reemplazó un equipo'],
  'pases:registrar': ['Registró un pase', 'persona'],
  'pases:entregar': ['Entregó equipos de un pase', 'persona'],
  'pases:completar': ['Completó un pase', 'persona'],
  'pases:anular': ['Anuló un pase', 'persona'],
  'cargas:deshacer': ['Deshizo una carga del parque informático', 'segundo'],
  'escalafon:aplicar': ['Aplicó una carga del escalafón'],
  'escalafon:descartar': ['Descartó una carga del escalafón'],
  'directorias:agregar': ['Agregó una directoría', 'texto'],
  'secciones:agregar': ['Agregó una sección'],
  'subsecciones:agregar': ['Agregó una subsección'],
  'tecnicos:agregar': ['Agregó un técnico', 'texto'],
  'grados:cambiar-prioridad': ['Cambió la prioridad de un grado'],
  'usuarios:crear-tecnico': ['Creó un técnico', 'texto'],
  'usuarios:restablecer-tecnico': ['Restableció la clave de un técnico', 'tecnico'],
  'usuarios:desbloquear-tecnico': ['Desbloqueó a un técnico', 'tecnico'],
  'usuarios:activar-tecnico': ['Activó o desactivó a un técnico', 'tecnico'],
  'usuarios:eliminar-tecnico': ['Eliminó a un técnico (queda en el registro)', 'tecnico'],
  'usuarios:cedula-tecnico': ['Vinculó la cédula de un técnico', 'tecnico'],
  'usuarios:crear-admin': ['Creó un administrador', 'texto'],
  'usuarios:restablecer-admin': ['Restableció la clave de un administrador', 'admin'],
  'usuarios:desbloquear-admin': ['Desbloqueó a un administrador', 'admin'],
  'usuarios:activar-admin': ['Activó o desactivó a un administrador', 'admin'],
  'usuarios:tipo-admin': ['Cambió el tipo de un administrador', 'admin'],
  'usuarios:habilitar-solicitante': ['Habilitó a un usuario solicitante', 'persona'],
  'usuarios:habilitar-lote': ['Habilitó usuarios solicitantes por grupo'],
  'usuarios:activar-solicitante': ['Activó o desactivó a un usuario solicitante'],
  'usuarios:quitar-solicitante': ['Quitó de la lista una cuenta del portal'],
  'sesion:cambiar-clave': ['Cambió su clave'],
  'solicitudes:registrar': ['Registró una solicitud (portal)'],
  'solicitudes:actualizar-datos': ['Actualizó sus datos (portal)'],
  'solicitudes:agregar-ubicacion': ['Agregó una directoría o sección (portal)'],
  'reportes:excel': ['Descargó un reporte en Excel'],
  'reportes:pdf': ['Descargó un reporte en PDF'],
  'reportes:informe': ['Descargó un informe'],
  'reportes:informe-tecnico': ['Descargó un informe técnico'],
  // El primer dato es el id del reparto: se anotan las siglas
  'reportes:guardar-siglas-informe': ['Cambió las siglas del informe de un reparto', 'segundo'],
  'reportes:ordenes': ['Imprimió órdenes de trabajo'],
  'reportes:equipos': ['Descargó un reporte de equipos'],
  'respaldo:usb': ['Sacó el backup externo'],
  'respaldo:programar': ['Programó el respaldo automático'],
  // Sin detalle: los datos son la clave y la frase
  'respaldo:frase': ['Cambió la frase de los respaldos'],
  'restaurar:abrir': ['Abrió Restaurar sistema'],
  'firmas:guardar': ['Cambió una firma de la orden de trabajo', 'texto'],
  // El primer dato es la clave: se anota solo el segundo, el motivo
  'encerar:ejecutar': [
    'Enceró el sistema (borró tickets, técnicos e informes técnicos)',
    'segundo'
  ],
  'conexiones:bloquear': ['Bloqueó una PC', 'pc'],
  'conexiones:permitir': ['Volvió a permitir una PC', 'pc'],
  'conexiones:eliminar': ['Eliminó una PC de Conexiones en red', 'pc'],
  'conexiones:cerrar-sesion': ['Cerró la sesión de otra PC', 'pc'],
  'inicio-servidor:activar': ['Activó la conexión automática'],
  'inicio-servidor:desactivar': ['Desactivó la conexión automática']
}

// Credencial con la que entro (066): el usuario del administrador o la cedula del tecnico o del
// solicitante
function credencial(s: Sesion): string | null {
  return s.rol === 'admin' ? (s.usuario ?? null) : (s.cedula ?? null)
}

function quien(s: Sesion): string {
  if (s.rol === 'admin') return s.usuario ?? s.nombre
  if (s.rol === 'usuario') return s.cedula ?? s.nombre
  return s.nombre
}

// "MAYO. CATI PEREZ JUAN" de una cedula del escalafon (o la cedula, si no consta)
async function personaDe(cedula: unknown): Promise<string | null> {
  const c = String(cedula ?? '').replace(/\D/g, '')
  if (c.length !== 10) return null
  const { rows } = await pool.query<{ nombre: string }>(
    `SELECT concat_ws('. ', nullif(g.nombre, 'SINDE'), p.nombres) AS nombre
     FROM personal p LEFT JOIN grados g ON g.id = p.grado_id WHERE p.cedula = $1`,
    [c]
  )
  return rows[0]?.nombre ?? `C.I. ${c}`
}

async function detalleDe(
  tipo: Detalle | undefined,
  datos: unknown[],
  resultado: unknown
): Promise<string | null> {
  const id = Number(datos[0])
  if (tipo === 'texto') return String(datos[0] ?? '').slice(0, 150) || null
  if (tipo === 'persona') return personaDe(datos[0])
  if (tipo === 'segundo') return String(datos[1] ?? '').slice(0, 150) || null
  // La PC y, al bloquear, el motivo
  if (tipo === 'pc')
    return (
      [resultado, datos[1]]
        .filter((t) => typeof t === 'string' && t.trim())
        .join(': ')
        .slice(0, 150) || null
    )
  if (tipo === 'equipoNuevo') {
    const e = resultado as { codigoTic?: string | null; codigo?: string | null } | null
    return e?.codigoTic || e?.codigo || null
  }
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
  if (tipo === 'equipo' || tipo === 'equipoPersona' || tipo === 'equipoMovido') {
    const { rows } = await pool.query<{ codigo: string | null }>(
      'SELECT coalesce(codigo_tic, codigo) AS codigo FROM equipos WHERE id = $1',
      [id]
    )
    const equipo = rows[0]?.codigo ?? null
    const cedula =
      tipo === 'equipoPersona'
        ? datos[1]
        : tipo === 'equipoMovido'
          ? (datos[2] as { cedula?: string } | null)?.cedula
          : undefined
    const persona = cedula ? await personaDe(cedula) : null
    return [equipo, persona && `a ${persona}`].filter(Boolean).join(' ') || null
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
    const base = [sesion.rol, quien(sesion), hostname(), accion[0], detalle]
    // Con nombre, credencial e IP (066); si la base todavia no tiene la 066, como antes
    await pool
      .query('SELECT registrar_actividad($1, $2, $3, $4, $5, $6, $7, $8)', [
        ...base,
        sesion.nombre,
        credencial(sesion),
        ipLocal()
      ])
      .catch(() => pool.query('SELECT registrar_actividad($1, $2, $3, $4, $5)', base))
  } catch {
    // Sin la 058 o sin conexion: no se anota, la accion ya se hizo
  }
}

// Pantalla "Registro de actividad": solo el administrador maestro. Fechas AAAA-MM-DD.
export function registrarIpcActividad(): void {
  manejar(
    'actividad:listar',
    async (
      _e,
      desde: unknown,
      hasta: unknown,
      texto: unknown,
      rol: unknown
    ): Promise<EntradaActividad[]> => {
      await exigirMaestro()
      const fecha = (v: unknown): string => {
        const t = String(v ?? '')
        if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) throw new Error('Elija las fechas.')
        return t
      }
      const filtroRol = ['admin', 'tecnico', 'fallidos'].includes(String(rol))
        ? String(rol)
        : 'todos'
      const datos = [fecha(desde), fecha(hasta), String(texto ?? '').slice(0, 100)]
      type Fila = Omit<EntradaActividad, 'fecha'> & { fecha: Date }
      // Con nombre, credencial e IP (066); si la base todavia no tiene la 066, como antes (y el
      // filtro por rol se hace aqui)
      const rows = await pool
        .query<Fila>('SELECT * FROM ver_actividad_completa($1, $2, $3, $4, 1000)', [
          ...datos,
          filtroRol
        ])
        .then((r) => r.rows)
        .catch(async () =>
          (
            await pool.query<Fila>('SELECT * FROM ver_actividad($1, $2, $3, 1000)', datos)
          ).rows.filter(
            (f) =>
              filtroRol === 'todos' ||
              (filtroRol === 'fallidos'
                ? f.accion === 'Clave equivocada al entrar'
                : f.rol === filtroRol)
          )
        )
      return rows.map((f) => ({ ...f, fecha: f.fecha.toISOString() }))
    }
  )
}
