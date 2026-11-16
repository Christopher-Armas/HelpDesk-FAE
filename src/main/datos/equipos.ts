import type { QueryResultRow } from 'pg'
import { pool } from '../db'
import {
  cruzarResponsable,
  directoriaDe,
  nombreDeEquipo,
  palabrasNombre,
  type DatoEquipo,
  type DirectoriaCatalogo,
  type FilaInventario,
  type FormatoInventario,
  type PersonaParaCruce
} from '../../shared/inventario'
import type { CatalogosPlantilla, FilaPlantilla } from '../../shared/plantillaEquipos'
import type {
  CambioInventario,
  CustodioNuevo,
  Equipo,
  EventoEquipo,
  FichaEquipoDatos,
  ItemEscalafon,
  MovimientoEquipo,
  ResumenEquipos,
  SituacionEquipo,
  TipoMovimiento,
  VistaPreviaInventario
} from '../../shared/tipos'

// Control de equipos (migraciones 033 y 035)

const iso = (fecha: Date | null): string | null => (fecha ? fecha.toISOString() : null)

const SELECCION = `
  SELECT e.*, r.nombre AS reparto, g.nombre || ' ' || p.nombres AS responsable,
         d.nombre AS directoria, s.nombre AS seccion,
         custodio_equipo(e) AS custodio, situacion_equipo(e) AS situacion
  FROM equipos e
  JOIN repartos r ON r.id = e.reparto_id
  LEFT JOIN personal p ON p.cedula = e.responsable_cedula
  LEFT JOIN grados g ON g.id = p.grado_id
  LEFT JOIN directorias d ON d.id = e.directoria_id
  LEFT JOIN secciones s ON s.id = e.seccion_id`

function aEquipo(f: QueryResultRow): Equipo {
  return {
    id: f.id,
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
    tipo: f.tipo,
    propiedad: f.propiedad,
    directoria: f.directoria,
    seccion: f.seccion,
    otros: f.otros,
    estado: f.estado,
    actualizadoEn: f.actualizado_en.toISOString(),
    usuario: f.usuario,
    correo: f.correo,
    ubicacionId: f.ubicacion_id,
    enReparacion: f.en_reparacion,
    custodio: f.custodio,
    situacion: f.situacion,
    directoriaId: f.directoria_id,
    seccionId: f.seccion_id,
    codigoTic: f.codigo_tic,
    conexion: f.conexion,
    directorioActivo: f.directorio_activo
  }
}

// El responsable de cada equipo: si el archivo trae la cédula (el TAG de OCS, 035), esa; si no, se
// busca en el escalafón por su nombre. Si hay una sola persona, se guarda su cédula; si hay varias o
// ninguna, queda sin responsable para asignarlo a mano.
// Desde el 2026-11-10 el cruce por nombre también usa el grado y el reparto del inventario, y se
// reconoce la directoría y la sección de cada equipo (036).
export type FilaParaPreparar = FilaInventario & {
  responsableCedula: string | null
  directoriaId: number | null
  seccionId: number | null
}

export async function cruzarResponsables(
  filas: FilaInventario[],
  repartoId: number
): Promise<FilaParaPreparar[]> {
  const [personal, grados, directorias] = await Promise.all([
    pool.query<{ cedula: string; nombres: string; grado: string; reparto_id: number }>(
      `SELECT p.cedula, p.nombres, g.nombre AS grado, p.reparto_id
       FROM personal p JOIN grados g ON g.id = p.grado_id`
    ),
    pool.query<{ nombre: string }>('SELECT nombre FROM grados'),
    pool.query<DirectoriaCatalogo>(
      `SELECT d.id, d.nombre,
              coalesce(json_agg(json_build_object('id', s.id, 'nombre', s.nombre))
                       FILTER (WHERE s.id IS NOT NULL), '[]') AS secciones
       FROM directorias d LEFT JOIN secciones s ON s.directoria_id = d.id
       GROUP BY d.id, d.nombre`
    )
  ])
  const personas: PersonaParaCruce[] = personal.rows.map((p) => ({
    cedula: p.cedula,
    palabras: new Set(palabrasNombre(p.nombres)),
    grado: p.grado,
    repartoId: p.reparto_id
  }))
  const palabrasGrado = new Set(grados.rows.flatMap((g) => palabrasNombre(g.nombre)))
  return filas.map((f) => {
    const lugar = directoriaDe(f.ubicacion, f.area, directorias.rows)
    const cruce = f.cedula
      ? f.cedula
      : f.responsable
        ? cruzarResponsable(f.responsable, personas, palabrasGrado, repartoId)
        : null
    return {
      ...f,
      responsableCedula: cruce && cruce !== 'varias' ? cruce : null,
      directoriaId: lugar?.directoriaId ?? null,
      seccionId: lugar?.seccionId ?? null
    }
  })
}

export async function prepararInventario(
  archivo: string,
  repartoId: number,
  filas: FilaParaPreparar[],
  errores: number,
  admin: string,
  pc: string
): Promise<{ vistaPrevia: VistaPreviaInventario; cambios: CambioInventario[] }> {
  const datos = filas.map((f) => ({
    fila: f.fila,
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
    area: f.area,
    otros: f.otros,
    directoria_id: f.directoriaId,
    seccion_id: f.seccionId
  }))
  const { rows } = await pool.query<{ carga: number }>(
    'SELECT preparar_inventario($1, $2, $3, $4, $5, $6) AS carga',
    [archivo, repartoId, JSON.stringify(datos), errores, admin, pc]
  )
  const carga = rows[0].carga
  const [vista, cambios] = await Promise.all([
    pool.query<{ v: VistaPreviaInventario }>('SELECT vista_previa_inventario($1) AS v', [carga]),
    pool.query(
      `SELECT fila, codigo, serial, mac, nombre, accion, detalle, responsable_cedula,
              responsable_texto
       FROM clasificar_inventario($1) ORDER BY accion, fila`,
      [carga]
    )
  ])
  return {
    vistaPrevia: vista.rows[0].v,
    cambios: cambios.rows.map((f) => ({
      fila: f.fila,
      equipo: nombreDeEquipo(f),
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

// Consulta de equipos: por código, serial, MAC, IP, nombre del equipo, cédula o nombre del
// responsable, y por reparto.
// Sin texto trae todos (2026-11-10: la pantalla los muestra al abrir). responsable: 'con' solo los
// que tienen la cédula de su responsable vinculada, 'sin' los que no. Hasta 3.000, por directoría.
export async function buscarEquipos(
  texto: string,
  repartoId: number | null,
  responsable: 'con' | 'sin' | null
): Promise<Equipo[]> {
  const patron = texto ? `%${texto.toUpperCase()}%` : null
  const { rows } = await pool.query(
    `${SELECCION}
     WHERE ($1::text IS NULL OR e.codigo LIKE $1 OR e.codigo_tic LIKE $1 OR upper(e.serial) LIKE $1
            OR upper(e.mac) LIKE $1 OR e.ip LIKE $1 OR upper(e.nombre) LIKE $1
            OR e.responsable_cedula LIKE $1
            OR upper(p.nombres) LIKE $1 OR upper(e.responsable_texto) LIKE $1)
       AND ($2::int IS NULL OR e.reparto_id = $2)
       AND ($3::text IS NULL OR ($3 = 'con') = (e.responsable_cedula IS NOT NULL))
     ORDER BY d.nombre NULLS LAST, s.nombre NULLS LAST, e.id
     LIMIT 3000`,
    [patron, repartoId, responsable]
  )
  return rows.map(aEquipo)
}

// Altas (fase 2): los equipos activos a cargo de una persona, para elegir el que trae (desde el
// 2026-11-10 se elige en "Equipo del problema" y se llena el código del bien solo)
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
  // El código del bien o el código TIC (043)
  const { rows } = await pool.query(`${SELECCION} WHERE e.codigo = $1 OR e.codigo_tic = $1`, [
    codigo
  ])
  return rows[0] ? aEquipo(rows[0]) : null
}

// Equipos activos sin responsable (no se encontraron o eran dudosos al cargar el inventario)
export async function equiposSinResponsable(): Promise<Equipo[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE e.responsable_cedula IS NULL AND e.estado = 'ACTIVO'
     ORDER BY r.nombre, e.codigo NULLS LAST, e.id`
  )
  return rows.map(aEquipo)
}

export async function asignarResponsable(id: number, cedula: string, pc: string): Promise<void> {
  await pool.query('SELECT asignar_responsable($1, $2, $3)', [id, cedula, pc])
}

// Los códigos de un equipo para buscar sus tickets: el del bien (si lo tiene) y el TIC (043)
export async function codigosDeEquipo(id: number): Promise<string[]> {
  const { rows } = await pool.query<{ codigo: string | null; codigo_tic: string }>(
    'SELECT codigo, codigo_tic FROM equipos WHERE id = $1',
    [id]
  )
  return rows[0] ? [rows[0].codigo_tic, ...(rows[0].codigo ? [rows[0].codigo] : [])] : []
}

export async function historialEquipo(id: number): Promise<EventoEquipo[]> {
  const { rows } = await pool.query(
    'SELECT fecha, nota, cambios, pc FROM equipos_historial WHERE equipo_id = $1 ORDER BY fecha DESC, id DESC',
    [id]
  )
  return rows.map((f) => ({
    fecha: iso(f.fecha) as string,
    nota: f.nota,
    cambios: f.cambios,
    pc: f.pc
  }))
}

// Formatos de archivo guardados (035): a qué título va cada dato
export async function listarFormatos(): Promise<FormatoInventario[]> {
  const { rows } = await pool.query<{ nombre: string; mapeo: Partial<Record<DatoEquipo, string>> }>(
    'SELECT nombre, mapeo FROM formatos_inventario ORDER BY actualizado_en DESC'
  )
  return rows
}

export async function guardarFormato(
  nombre: string,
  mapeo: Partial<Record<DatoEquipo, string>>
): Promise<void> {
  await pool.query('SELECT guardar_formato_inventario($1, $2)', [nombre, JSON.stringify(mapeo)])
}

// Buscar otro equipo desde Altas (el asignado no es, o el problema es de otro PC): solo los
// activos, por código, serie, MAC, IP, nombre del equipo o del responsable. Hasta 20.
export async function buscarEquiposParaTicket(texto: string): Promise<Equipo[]> {
  const patron = `%${texto.toUpperCase()}%`
  const { rows } = await pool.query(
    `${SELECCION}
     WHERE e.estado = 'ACTIVO'
       AND (e.codigo LIKE $1 OR e.codigo_tic LIKE $1 OR upper(e.serial) LIKE $1 OR upper(e.mac) LIKE $1 OR e.ip LIKE $1
            OR upper(e.nombre) LIKE $1 OR upper(p.nombres) LIKE $1 OR upper(e.responsable_texto) LIKE $1)
     ORDER BY e.codigo NULLS LAST, e.id
     LIMIT 20`,
    [patron]
  )
  return rows.map(aEquipo)
}

// Registra un equipo que no estaba en el inventario, a nombre del solicitante (Altas, 037)
export async function registrarEquipo(
  cedula: string,
  datos: Record<string, string>,
  pc: string
): Promise<Equipo> {
  const { rows } = await pool.query<{ id: number }>('SELECT registrar_equipo($1, $2, $3) AS id', [
    cedula,
    JSON.stringify(datos),
    pc
  ])
  const equipo = await pool.query(`${SELECCION} WHERE e.id = $1`, [rows[0].id])
  return aEquipo(equipo.rows[0])
}

// Panel de equipos (migraciones 041 y 042): técnicos y administradores

// La lista del panel: por código, serie, MAC, IP, nombre del equipo, usuario, correo o custodio, y
// por situación. Hasta 3000.
export async function equiposDelPanel(
  texto: string,
  situacion: SituacionEquipo | null
): Promise<Equipo[]> {
  const patron = `%${texto.toUpperCase()}%`
  const { rows } = await pool.query(
    `${SELECCION}
     WHERE ($1 = '%%' OR e.codigo LIKE $1 OR e.codigo_tic LIKE $1 OR upper(e.serial) LIKE $1 OR upper(e.mac) LIKE $1
            OR e.ip LIKE $1 OR upper(e.nombre) LIKE $1 OR upper(e.usuario) LIKE $1
            OR upper(e.correo) LIKE $1 OR upper(custodio_equipo(e)) LIKE $1
            OR e.responsable_cedula LIKE $1)
       AND ($2::text IS NULL OR situacion_equipo(e) = $2)
     ORDER BY e.actualizado_en DESC, e.id DESC
     LIMIT 3000`,
    [patron, situacion]
  )
  return rows.map(aEquipo)
}

export async function resumenEquipos(): Promise<ResumenEquipos> {
  const { rows } = await pool.query<{ situacion: SituacionEquipo; n: number }>(
    'SELECT situacion_equipo(e) AS situacion, count(*)::int AS n FROM equipos e GROUP BY 1'
  )
  const resumen: ResumenEquipos = {
    total: 0,
    ASIGNADO: 0,
    'EN BODEGA': 0,
    'EN REPARACIÓN': 0,
    'SIN CUSTODIO': 0,
    BAJA: 0
  }
  for (const f of rows) {
    resumen[f.situacion] = f.n
    if (f.situacion !== 'BAJA') resumen.total += f.n
  }
  return resumen
}

export async function equipoPorId(id: number): Promise<Equipo> {
  const { rows } = await pool.query(`${SELECCION} WHERE e.id = $1`, [id])
  if (!rows[0]) throw new Error('No existe ese equipo.')
  return aEquipo(rows[0])
}

export async function listarUbicaciones(): Promise<ItemEscalafon[]> {
  const { rows } = await pool.query<ItemEscalafon>(
    'SELECT id, nombre FROM ubicaciones WHERE activa ORDER BY nombre'
  )
  return rows
}

export async function agregarUbicacion(nombre: string): Promise<number> {
  const { rows } = await pool.query<{ id: number }>('SELECT agregar_ubicacion($1) AS id', [nombre])
  return rows[0].id
}

// La ficha como la esperan ingresar_equipo y editar_equipo
function fichaParaBase(f: FichaEquipoDatos): Record<string, unknown> {
  return {
    codigo: f.codigo,
    serial: f.serial,
    nombre: f.nombre,
    usuario: f.usuario,
    correo: f.correo,
    tipo: f.tipo,
    propiedad: f.propiedad,
    marca: f.marca,
    modelo: f.modelo,
    mac: f.mac,
    ip: f.ip,
    almacenamiento: f.almacenamiento,
    memoria: f.memoria,
    procesador: f.procesador,
    sistema: f.sistema,
    conexion: f.conexion,
    directorio_activo: f.directorioActivo,
    reparto_id: f.repartoId,
    directoria_id: f.directoriaId,
    seccion_id: f.seccionId
  }
}

function custodioParaBase(c: CustodioNuevo): Record<string, unknown> {
  if ('cedula' in c) return { cedula: c.cedula }
  if ('ubicacionId' in c) return { ubicacion_id: c.ubicacionId }
  return { nombre: c.nombre, reparto_id: c.repartoId ?? null }
}

export async function ingresarEquipo(
  ficha: FichaEquipoDatos,
  custodio: CustodioNuevo,
  usuario: string,
  pc: string
): Promise<Equipo> {
  const { rows } = await pool.query<{ id: number }>(
    'SELECT ingresar_equipo($1, $2, NULL, $3, $4) AS id',
    [JSON.stringify(fichaParaBase(ficha)), JSON.stringify(custodioParaBase(custodio)), usuario, pc]
  )
  return equipoPorId(rows[0].id)
}

export async function editarEquipo(
  id: number,
  ficha: FichaEquipoDatos,
  usuario: string,
  pc: string
): Promise<Equipo> {
  await pool.query('SELECT editar_equipo($1, $2, $3, $4)', [
    id,
    JSON.stringify(fichaParaBase(ficha)),
    usuario,
    pc
  ])
  return equipoPorId(id)
}

// Devuelve el número del movimiento (el del acta)
export async function moverEquipo(
  id: number,
  tipo: TipoMovimiento,
  custodio: CustodioNuevo | null,
  motivo: string,
  usuario: string,
  pc: string
): Promise<number> {
  const { rows } = await pool.query<{ mov: number }>(
    'SELECT mover_equipo($1, $2, $3, $4, $5, $6) AS mov',
    [id, tipo, custodio ? JSON.stringify(custodioParaBase(custodio)) : null, motivo, usuario, pc]
  )
  return rows[0].mov
}

// Un movimiento con su equipo (para el acta)
export async function movimientoPorId(
  id: number
): Promise<{ movimiento: MovimientoEquipo; equipoId: number }> {
  const { rows } = await pool.query('SELECT * FROM equipos_movimientos WHERE id = $1', [id])
  if (!rows[0]) throw new Error('No existe ese movimiento.')
  return { movimiento: aMovimiento(rows[0]), equipoId: rows[0].equipo_id }
}

export async function movimientosEquipo(id: number): Promise<MovimientoEquipo[]> {
  const { rows } = await pool.query(
    'SELECT * FROM equipos_movimientos WHERE equipo_id = $1 ORDER BY fecha DESC, id DESC',
    [id]
  )
  return rows.map(aMovimiento)
}

function aMovimiento(f: QueryResultRow): MovimientoEquipo {
  return {
    id: f.id,
    fecha: f.fecha.toISOString(),
    tipo: f.tipo,
    deCustodio: f.de_custodio,
    deCedula: f.de_cedula,
    aCustodio: f.a_custodio,
    aCedula: f.a_cedula,
    motivo: f.motivo,
    usuario: f.usuario,
    pc: f.pc
  }
}

// Plantilla de equipos (paso 3): lo que la revisión necesita saber de la base
export async function catalogosPlantilla(): Promise<CatalogosPlantilla> {
  const [repartos, directorias, ubicaciones, cedulas, ya] = await Promise.all([
    pool.query<{ id: number; nombre: string }>('SELECT id, nombre FROM repartos ORDER BY nombre'),
    pool.query<{ id: number; nombre: string; secciones: { id: number; nombre: string }[] }>(
      `SELECT d.id, d.nombre,
              coalesce(json_agg(json_build_object('id', s.id, 'nombre', s.nombre) ORDER BY s.nombre)
                       FILTER (WHERE s.id IS NOT NULL), '[]') AS secciones
       FROM directorias d LEFT JOIN secciones s ON s.directoria_id = d.id
       GROUP BY d.id, d.nombre ORDER BY d.nombre`
    ),
    pool.query<{ id: number; nombre: string }>(
      'SELECT id, nombre FROM ubicaciones WHERE activa ORDER BY nombre'
    ),
    pool.query<{ cedula: string }>('SELECT cedula FROM personal'),
    pool.query<{ codigo: string | null; serial: string | null }>(
      'SELECT codigo, serial FROM equipos'
    )
  ])
  return {
    repartos: repartos.rows,
    directorias: directorias.rows,
    ubicaciones: ubicaciones.rows,
    cedulas: new Set(cedulas.rows.map((f) => f.cedula)),
    codigos: new Set(ya.rows.flatMap((f) => (f.codigo ? [f.codigo] : []))),
    series: new Set(ya.rows.flatMap((f) => (f.serial ? [f.serial] : [])))
  }
}

// Carga todas las filas revisadas en una sola transacción: si una falla, no queda ninguna.
// Devuelve cuántos equipos se ingresaron.
export async function cargarPlantilla(
  filas: FilaPlantilla[],
  archivo: string,
  usuario: string,
  pc: string
): Promise<number> {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    for (const f of filas) {
      try {
        await cliente.query('SELECT ingresar_equipo($1, $2, $3, $4, $5)', [
          JSON.stringify(fichaParaBase(f.ficha)),
          JSON.stringify(custodioParaBase(f.custodio)),
          `Cargado con la plantilla ${archivo}`,
          usuario,
          pc
        ])
      } catch (err) {
        throw new Error(`Fila ${f.fila}: ${err instanceof Error ? err.message : err}`)
      }
    }
    await cliente.query('COMMIT')
    return filas.length
  } catch (err) {
    await cliente.query('ROLLBACK')
    throw err
  } finally {
    cliente.release()
  }
}
