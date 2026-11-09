import type { QueryResultRow } from 'pg'
import { pool } from '../db'
import {
  cruzarResponsable,
  palabrasNombre,
  type FilaInventario,
  type PersonaParaCruce
} from '../../shared/inventario'
import type {
  CambioInventario,
  Equipo,
  EventoEquipo,
  VistaPreviaInventario
} from '../../shared/tipos'

// Control de equipos (migración 033)

const iso = (fecha: Date | null): string | null => (fecha ? fecha.toISOString() : null)

const SELECCION = `
  SELECT e.*, r.nombre AS reparto, g.nombre || ' ' || p.nombres AS responsable
  FROM equipos e
  JOIN repartos r ON r.id = e.reparto_id
  LEFT JOIN personal p ON p.cedula = e.responsable_cedula
  LEFT JOIN grados g ON g.id = p.grado_id`

function aEquipo(f: QueryResultRow): Equipo {
  return {
    codigo: f.codigo,
    repartoId: f.reparto_id,
    reparto: f.reparto,
    responsableCedula: f.responsable_cedula,
    responsable: f.responsable,
    responsableTexto: f.responsable_texto,
    serial: f.serial,
    marca: f.marca,
    modelo: f.modelo,
    nombre: f.nombre,
    mac: f.mac,
    ip: f.ip,
    sistema: f.sistema,
    almacenamiento: f.almacenamiento,
    procesador: f.procesador,
    memoria: f.memoria,
    ubicacion: f.ubicacion,
    area: f.area,
    estado: f.estado,
    actualizadoEn: f.actualizado_en.toISOString()
  }
}

// Busca al responsable de cada equipo en el escalafón por su nombre. Si hay una sola persona, se
// guarda su cédula; si hay varias o ninguna, queda sin responsable para asignarlo a mano.
export async function cruzarResponsables(
  filas: FilaInventario[]
): Promise<(FilaInventario & { responsableCedula: string | null })[]> {
  const [personal, grados] = await Promise.all([
    pool.query<{ cedula: string; nombres: string }>('SELECT cedula, nombres FROM personal'),
    pool.query<{ nombre: string }>('SELECT nombre FROM grados')
  ])
  const personas: PersonaParaCruce[] = personal.rows.map((p) => ({
    cedula: p.cedula,
    palabras: new Set(palabrasNombre(p.nombres))
  }))
  const palabrasGrado = new Set(grados.rows.flatMap((g) => palabrasNombre(g.nombre)))
  return filas.map((f) => {
    const cruce = f.responsable ? cruzarResponsable(f.responsable, personas, palabrasGrado) : null
    return { ...f, responsableCedula: cruce && cruce !== 'varias' ? cruce : null }
  })
}

export async function prepararInventario(
  archivo: string,
  repartoId: number,
  filas: (FilaInventario & { responsableCedula: string | null })[],
  errores: number,
  admin: string,
  pc: string
): Promise<{ vistaPrevia: VistaPreviaInventario; cambios: CambioInventario[] }> {
  const datos = filas.map((f) => ({
    codigo: f.codigo,
    responsable_cedula: f.responsableCedula,
    responsable_texto: f.responsable,
    serial: f.serial,
    marca: f.marca,
    modelo: f.modelo,
    nombre: f.nombre,
    mac: f.mac,
    ip: f.ip,
    sistema: f.sistema,
    almacenamiento: f.almacenamiento,
    procesador: f.procesador,
    memoria: f.memoria,
    ubicacion: f.ubicacion,
    area: f.area
  }))
  const { rows } = await pool.query<{ carga: number }>(
    'SELECT preparar_inventario($1, $2, $3, $4, $5, $6) AS carga',
    [archivo, repartoId, JSON.stringify(datos), errores, admin, pc]
  )
  const carga = rows[0].carga
  const [vista, cambios] = await Promise.all([
    pool.query<{ v: VistaPreviaInventario }>('SELECT vista_previa_inventario($1) AS v', [carga]),
    pool.query(
      `SELECT codigo, accion, detalle, responsable_cedula, responsable_texto
       FROM clasificar_inventario($1) ORDER BY accion, codigo`,
      [carga]
    )
  ])
  return {
    vistaPrevia: vista.rows[0].v,
    cambios: cambios.rows.map((f) => ({
      codigo: f.codigo,
      accion: f.accion,
      detalle: f.detalle || null,
      responsableCedula: f.responsable_cedula,
      responsableTexto: f.responsable_texto
    }))
  }
}

export async function aplicarInventario(carga: number): Promise<VistaPreviaInventario> {
  const { rows } = await pool.query<{ v: VistaPreviaInventario }>(
    'SELECT aplicar_inventario($1) AS v',
    [carga]
  )
  return rows[0].v
}

export async function descartarInventario(carga: number): Promise<void> {
  await pool.query('SELECT descartar_inventario($1)', [carga])
}

// Consulta de equipos: por código, serial, MAC, IP, cédula o nombre del responsable, y por reparto.
// Hasta 300, los más recientes primero.
export async function buscarEquipos(texto: string, repartoId: number | null): Promise<Equipo[]> {
  const patron = texto ? `%${texto.toUpperCase()}%` : null
  const { rows } = await pool.query(
    `${SELECCION}
     WHERE ($1::text IS NULL OR e.codigo LIKE $1 OR upper(e.serial) LIKE $1
            OR upper(e.mac) LIKE $1 OR e.ip LIKE $1 OR e.responsable_cedula LIKE $1
            OR upper(p.nombres) LIKE $1 OR upper(e.responsable_texto) LIKE $1)
       AND ($2::int IS NULL OR e.reparto_id = $2)
     ORDER BY e.actualizado_en DESC, e.codigo
     LIMIT 300`,
    [patron, repartoId]
  )
  return rows.map(aEquipo)
}

// Altas (fase 2): los equipos activos a cargo de una persona, para elegir el que trae
export async function equiposDePersona(cedula: string): Promise<Equipo[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE e.responsable_cedula = $1 AND e.estado = 'ACTIVO' ORDER BY e.codigo`,
    [cedula]
  )
  return rows.map(aEquipo)
}

// Altas: el equipo de un código escrito a mano o escaneado (para decir de quién es); null si no
// está en el inventario
export async function equipoPorCodigo(codigo: string): Promise<Equipo | null> {
  const { rows } = await pool.query(`${SELECCION} WHERE e.codigo = $1`, [codigo])
  return rows[0] ? aEquipo(rows[0]) : null
}

// Equipos activos sin responsable (no se encontraron o eran dudosos al cargar el inventario)
export async function equiposSinResponsable(): Promise<Equipo[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE e.responsable_cedula IS NULL AND e.estado = 'ACTIVO'
     ORDER BY r.nombre, e.codigo`
  )
  return rows.map(aEquipo)
}

export async function asignarResponsable(
  codigo: string,
  cedula: string,
  pc: string
): Promise<void> {
  await pool.query('SELECT asignar_responsable($1, $2, $3)', [codigo, cedula, pc])
}

export async function historialEquipo(codigo: string): Promise<EventoEquipo[]> {
  const { rows } = await pool.query(
    'SELECT fecha, nota, cambios, pc FROM equipos_historial WHERE codigo = $1 ORDER BY fecha DESC, id DESC',
    [codigo]
  )
  return rows.map((f) => ({
    fecha: iso(f.fecha) as string,
    nota: f.nota,
    cambios: f.cambios,
    pc: f.pc
  }))
}
