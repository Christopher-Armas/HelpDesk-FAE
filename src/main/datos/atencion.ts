import type { PoolClient } from 'pg'
import { pool } from '../db'
import {
  ESTADOS,
  type AvisoCampana,
  type BandejaAtencion,
  type DatosDevolucion,
  type DatosSolucion,
  type EventoHistorial,
  type DatosRetomar,
  type Plazos,
  type Tecnico,
  type TicketAtencion
} from '../../shared/tipos'

const iso = (fecha: Date | null): string | null => (fecha ? fecha.toISOString() : null)

// Tickets que el tecnico tiene que atender: pendientes, en proceso, en espera, y archivados o
// cerrados por fin de ano (031) cuyo equipo sigue en TICs (equipos por devolver). Del mas nuevo al
// mas antiguo.
export async function listarBandeja(): Promise<BandejaAtencion> {
  const { rows } = await pool.query(
    `SELECT t.id, t.anio, t.numero, (SELECT nombre FROM repartos WHERE id = t.reparto_id) AS sigla, t.creado_en, t.estado_id,
            e.nombre AS estado, t.cedula,
            g.nombre || ' ' || p.nombres AS solicitante, r.nombre AS reparto, t.telefono,
            t.descripcion, t.tecnico_id, tc.nombres AS tecnico, t.motivo_espera,
            t.en_espera_desde, t.equipo_recibido_en, t.archivado_en, t.equipo_entregado_por,
            t.equipo_marca_modelo, t.equipo_codigo, t.equipo_entregado_cedula,
            t.equipo_devuelto_en, t.solucion,
            -- Prioridad (067); asi una base sin la 067 no falla
            (to_jsonb(t) ->> 'prioridad')::smallint AS prioridad,
            (to_jsonb(t) ->> 'caso_prioritario')::boolean AS caso_prioritario
     FROM tickets t
     JOIN estados e ON e.id = t.estado_id
     JOIN personal p ON p.cedula = t.cedula
     JOIN grados g ON g.id = p.grado_id
     JOIN repartos r ON r.id = p.reparto_id
     LEFT JOIN tecnicos tc ON tc.id = t.tecnico_id
     WHERE t.estado_id IN (1, 2, 3)
        OR (t.estado_id IN (4, 7) AND t.equipo_recibido_en IS NOT NULL
            AND t.equipo_devuelto_en IS NULL)
     ORDER BY t.creado_en DESC, t.id DESC`
  )
  const tickets: TicketAtencion[] = rows.map((f) => ({
    id: f.id,
    numero: f.numero,
    anio: f.anio,
    sigla: f.sigla,
    creadoEn: f.creado_en.toISOString(),
    estadoId: f.estado_id,
    estado: f.estado,
    cedula: f.cedula,
    solicitante: f.solicitante,
    reparto: f.reparto,
    telefono: f.telefono,
    descripcion: f.descripcion,
    tecnicoId: f.tecnico_id,
    tecnico: f.tecnico,
    motivoEspera: f.motivo_espera,
    enEsperaDesde: iso(f.en_espera_desde),
    equipoRecibidoEn: iso(f.equipo_recibido_en),
    archivadoEn: iso(f.archivado_en),
    equipoEntregadoPor: f.equipo_entregado_por,
    equipoModelo: f.equipo_marca_modelo,
    equipoCodigo: f.equipo_codigo,
    equipoEntregadoCedula: f.equipo_entregado_cedula,
    equipoDevueltoEn: iso(f.equipo_devuelto_en),
    solucion: f.solucion,
    prioridad: f.prioridad ?? 1,
    casoPrioritario: f.caso_prioritario === true
  }))
  return { tickets, ...(await leerPlazos()) }
}

// Los plazos de la base: 7 dias del equipo en TICs, 30 dias en espera, 3 meses archivado y 7 dias
// para atender sin equipo (029)
export async function leerPlazos(): Promise<Plazos> {
  const { rows } = await pool.query<{
    espera: number
    repuesto: number
    archivado: number
    atencion: number
  }>(
    `SELECT dias_espera() AS espera, dias_repuesto() AS repuesto,
            meses_archivado() AS archivado, dias_atencion() AS atencion`
  )
  return {
    diasEspera: rows[0].espera,
    diasRepuesto: rows[0].repuesto,
    mesesArchivado: rows[0].archivado,
    diasAtencion: rows[0].atencion
  }
}

// Historial de varios tickets en una sola consulta (Reportes, para las ordenes de trabajo)
export async function historialDeVarios(ids: number[]): Promise<Map<number, EventoHistorial[]>> {
  const { rows } = await pool.query(
    `SELECT h.ticket_id, h.fecha, e.nombre AS estado, tc.nombres AS tecnico, h.nota, h.pc
     FROM ticket_historial h
     JOIN estados e ON e.id = h.estado_nuevo
     LEFT JOIN tecnicos tc ON tc.id = h.tecnico_id
     WHERE h.ticket_id = ANY($1)
     ORDER BY h.fecha, h.id`,
    [ids]
  )
  const porTicket = new Map<number, EventoHistorial[]>()
  for (const f of rows) {
    const lista = porTicket.get(f.ticket_id) ?? []
    lista.push({
      fecha: f.fecha.toISOString(),
      estado: f.estado,
      tecnico: f.tecnico,
      nota: f.nota,
      pc: f.pc
    })
    porTicket.set(f.ticket_id, lista)
  }
  return porTicket
}

export async function listarHistorial(ticketId: number): Promise<EventoHistorial[]> {
  const { rows } = await pool.query(
    `SELECT h.fecha, e.nombre AS estado, tc.nombres AS tecnico, h.nota, h.pc
     FROM ticket_historial h
     JOIN estados e ON e.id = h.estado_nuevo
     LEFT JOIN tecnicos tc ON tc.id = h.tecnico_id
     WHERE h.ticket_id = $1
     ORDER BY h.fecha, h.id`,
    [ticketId]
  )
  return rows.map((f) => ({
    fecha: f.fecha.toISOString(),
    estado: f.estado,
    tecnico: f.tecnico,
    nota: f.nota,
    pc: f.pc
  }))
}

export async function listarTecnicos(): Promise<Tecnico[]> {
  const { rows } = await pool.query<Tecnico>(
    'SELECT id, nombres FROM tecnicos WHERE activo ORDER BY nombres'
  )
  return rows
}

// ---------- Avisos de la campana ----------

// Por ahora la campana avisa solo una cosa: los equipos que hay que devolver (archivados con el
// equipo en TICs porque se cumplio el plazo y, desde la 029, EN ESPERA con los 7 dias cumplidos).
// El aviso se quita solo al marcar "Equipo devuelto". Del mas nuevo al mas antiguo.
export async function listarAvisos(): Promise<AvisoCampana[]> {
  const { rows } = await pool.query(
    `SELECT t.id, t.anio, t.numero, (SELECT nombre FROM repartos WHERE id = t.reparto_id) AS sigla,
            g.nombre || ' ' || p.nombres AS solicitante, t.descripcion,
            coalesce(t.archivado_en, t.equipo_recibido_en + make_interval(days => dias_espera()))
              AS archivado_en
     FROM tickets t
     JOIN personal p ON p.cedula = t.cedula
     JOIN grados g ON g.id = p.grado_id
     WHERE t.equipo_recibido_en IS NOT NULL AND t.equipo_devuelto_en IS NULL
       AND (t.estado_id IN (4, 7)
            OR (t.estado_id = 3
                AND t.equipo_recibido_en + make_interval(days => dias_espera()) <= now()))
     ORDER BY 4 DESC, t.id DESC`
  )
  return rows.map((f) => ({
    ticketId: f.id,
    numero: f.numero,
    anio: f.anio,
    sigla: f.sigla,
    solicitante: f.solicitante,
    descripcion: f.descripcion,
    fecha: f.archivado_en.toISOString()
  }))
}

// Agrega un tecnico (o devuelve el que ya existe con ese nombre) y devuelve su id (migracion 004)
export async function agregarTecnico(nombres: string): Promise<number> {
  const { rows } = await pool.query<{ id: number }>('SELECT agregar_tecnico($1) AS id', [nombres])
  return rows[0].id
}

// Archiva los tickets en espera vencidos. Se puede llamar muchas veces sin dano.
export async function archivarVencidos(pc: string): Promise<number> {
  return enTransaccion(pc, async (cliente) => {
    const { rows } = await cliente.query<{ total: number }>('SELECT archivar_vencidos() AS total')
    return rows[0].total
  })
}

// Abre una transaccion que deja la PC anotada en el historial de los cambios
export async function enTransaccion<T>(
  pc: string,
  trabajo: (cliente: PoolClient) => Promise<T>
): Promise<T> {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    await cliente.query(`SELECT set_config('helpdesk.pc', $1, true)`, [pc])
    const resultado = await trabajo(cliente)
    await cliente.query('COMMIT')
    return resultado
  } catch (error) {
    await cliente.query('ROLLBACK')
    throw error
  } finally {
    cliente.release()
  }
}

// Cambia un ticket solo si sigue en uno de los estados esperados. Si otra PC ya lo cambio, avisa.
export async function cambiar(
  pc: string,
  id: number,
  estadosEsperados: number[],
  asignaciones: string,
  valores: unknown[] = []
): Promise<void> {
  await enTransaccion(pc, async (cliente) => {
    const { rowCount } = await cliente.query(
      `UPDATE tickets SET ${asignaciones} WHERE id = $1 AND estado_id = ANY($2)`,
      [id, estadosEsperados, ...valores]
    )
    if (rowCount === 0) {
      throw new Error('Otra PC ya cambió este ticket. Se actualizó la lista: revíselo de nuevo.')
    }
  })
}

// De PENDIENTE a EN PROCESO. El equipo ya se marco en Altas (migracion 006): el tecnico solo elige quien.
export function tomar(pc: string, id: number, tecnicoId: number): Promise<void> {
  return cambiar(pc, id, [ESTADOS.PENDIENTE], 'estado_id = 2, tecnico_id = $3', [tecnicoId])
}

// De PENDIENTE o EN PROCESO a SOLUCIONADO, con categoria, falla y solucion (migracion 002).
// Si el equipo esta en TICs, se entrega en ese momento: la base exige quien se lo lleva (013) y se
// guarda su cedula (025).
export function solucionar(pc: string, id: number, datos: DatosSolucion): Promise<void> {
  return cambiar(
    pc,
    id,
    [ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO],
    `estado_id = 5, tecnico_id = coalesce($3, tecnico_id), categoria_id = $4,
     falla_encontrada = $5, solucion = $6, equipo_retirado_por = $7, equipo_retirado_cedula = $8`,
    [
      datos.tecnicoId,
      datos.categoriaId,
      datos.falla,
      datos.solucion,
      datos.retiradoPor,
      datos.retiradoCedula
    ]
  )
}

// De EN PROCESO a EN ESPERA (falta repuesto). Sigue en proceso: el plazo no se reinicia ni se detiene.
export function ponerEnEspera(pc: string, id: number, motivo: string): Promise<void> {
  return cambiar(pc, id, [ESTADOS.EN_PROCESO], 'estado_id = 3, motivo_espera = $3', [motivo])
}

// De EN ESPERA a EN PROCESO (llego el repuesto antes del plazo). Si el equipo se devolvio mientras
// esperaba (029), la persona lo trae de nuevo: se usan los datos nuevos aunque vengan vacios, para
// que la base los exija (como en Modificacion).
export function retomar(pc: string, id: number, equipo: DatosRetomar | null): Promise<void> {
  return cambiar(
    pc,
    id,
    [ESTADOS.EN_ESPERA],
    `estado_id = 2,
     equipo_entregado_por = CASE WHEN equipo_devuelto_en IS NOT NULL THEN $3 ELSE equipo_entregado_por END,
     equipo_marca_modelo = CASE WHEN equipo_devuelto_en IS NOT NULL THEN $4 ELSE equipo_marca_modelo END,
     equipo_entregado_cedula = CASE WHEN equipo_devuelto_en IS NOT NULL THEN $5 ELSE equipo_entregado_cedula END`,
    [equipo?.entregadoPor ?? null, equipo?.modelo ?? null, equipo?.entregadoCedula ?? null]
  )
}

// De ARCHIVADO a EN PROCESO (llego el repuesto despues del plazo; mismo numero). En Atencion el equipo
// sigue en TICs: la base empieza el plazo de nuevo (migracion 011). Si se archivo sin que nadie lo
// tomara, no tiene tecnico y hay que elegir uno (tecnicoId); si ya tenia, se mantiene.
export function reabrir(pc: string, id: number, tecnicoId: number | null): Promise<void> {
  return cambiar(
    pc,
    id,
    [ESTADOS.ARCHIVADO],
    // Sin motivo: el de una reactivacion anterior no debe repetirse en el historial (014)
    'estado_id = 2, tecnico_id = coalesce($3, tecnico_id), motivo_reactivacion = NULL',
    [tecnicoId]
  )
}

// Equipo devuelto a la persona, con el motivo (migracion 008) y quien se lo lleva con su cedula
// (025): quita el aviso y el ticket sigue en su estado. ARCHIVADO, EN ESPERA desde la 029 (a los
// 7 dias el equipo se devuelve aunque el repuesto todavia no llegue) o NO SOLUCIONADO por el cierre
// de ano con el equipo todavia en TICs (031)
export function equipoDevuelto(pc: string, id: number, datos: DatosDevolucion): Promise<void> {
  return cambiar(
    pc,
    id,
    [ESTADOS.ARCHIVADO, ESTADOS.EN_ESPERA, ESTADOS.NO_SOLUCIONADO],
    `equipo_devuelto_en = now(), motivo_devolucion = $3, equipo_retirado_por = $4,
     equipo_retirado_cedula = $5`,
    [datos.motivo, datos.retiradoPor, datos.retiradoCedula]
  )
}

// PENDIENTE o EN PROCESO → ANULADO (Bajas): ticket equivocado o duplicado. Nunca se borra de la base,
// queda con su motivo; la base exige el motivo y no deja anular desde otro estado.
export function anular(pc: string, id: number, motivo: string): Promise<void> {
  return cambiar(
    pc,
    id,
    [ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO],
    'estado_id = 6, motivo_anulacion = $3',
    [motivo]
  )
}
