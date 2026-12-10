import type { QueryResult, QueryResultRow } from 'pg'
import { pool } from '../db'
import type { ConsultaEquipoTicket, PaginaEquipoTicket } from '../../shared/seleccionEquipo'
import {
  CAMPOS_COMPONENTE,
  componenteDe,
  type ConsultaParque,
  type PaginaParque
} from '../../shared/parqueInformatico'
import {
  abreviarUnidad,
  buscarResponsable,
  directoriaDe,
  macBuscada,
  nombreDeEquipo,
  palabrasNombre,
  type DatoEquipo,
  type DirectoriaCatalogo,
  type FilaInventario,
  type FormatoInventario,
  type CandidatoResponsable,
  type PersonaParaCruce
} from '../../shared/inventario'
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
  DirectoriaDeUnidad,
  ParqueDeReparto,
  RevisionCargaInventario,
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
    directorioActivo: f.directorio_activo,
    tag: f.tag_ocs
  }
}

// El responsable de cada equipo: si el archivo trae la cedula (el TAG de OCS, 035), esa; si no, se
// busca en el escalafon por su nombre. Si hay una sola persona, se guarda su cedula; si hay varias o
// ninguna, queda sin responsable para asignarlo a mano.
// Desde el 2026-11-10 el cruce por nombre tambien usa el grado y el reparto del inventario, y se
// reconoce la directoria y la seccion de cada equipo (036).
// Desde la 085 solo se asigna solo el responsable seguro (buscarResponsable); los dudosos llevan
// sus personas posibles para elegir en la vista previa.
export type FilaParaPreparar = FilaInventario & {
  responsableCedula: string | null
  directoriaId: number | null
  seccionId: number | null
  candidatos: CandidatoResponsable[]
  responsableDudoso: boolean
}

export async function catalogoDirectorias(): Promise<DirectoriaCatalogo[]> {
  const { rows } = await pool.query<DirectoriaCatalogo>(
    `SELECT d.id, d.nombre, d.reparto_id AS "repartoId",
            coalesce(json_agg(json_build_object('id', s.id, 'nombre', s.nombre) ORDER BY s.nombre)
                     FILTER (WHERE s.id IS NOT NULL), '[]') AS secciones
     FROM directorias d LEFT JOIN secciones s ON s.directoria_id = d.id
     GROUP BY d.id, d.nombre ORDER BY d.nombre`
  )
  return rows
}

export async function cruzarResponsables(
  filas: FilaInventario[],
  repartoId: number
): Promise<FilaParaPreparar[]> {
  const [personal, grados, directorias, usaGenerales] = await Promise.all([
    // Solo las personas vigentes: la base no acepta de responsable a quien ya no consta
    pool.query<{
      cedula: string
      nombres: string
      grado: string
      reparto_id: number
      reparto: string
    }>(
      `SELECT p.cedula, p.nombres, g.nombre AS grado, p.reparto_id, r.nombre AS reparto
       FROM personal p JOIN grados g ON g.id = p.grado_id JOIN repartos r ON r.id = p.reparto_id
       WHERE p.vigente`
    ),
    pool.query<{ nombre: string }>('SELECT nombre FROM grados'),
    catalogoDirectorias(),
    // Un reparto de la sede ya tiene equipos con las directorias generales (085)
    pool.query<{ usa: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM equipos e JOIN directorias d ON d.id = e.directoria_id
                      WHERE e.reparto_id = $1 AND d.reparto_id IS NULL) AS usa`,
      [repartoId]
    )
  ])
  const personas: PersonaParaCruce[] = personal.rows.map((p) => ({
    cedula: p.cedula,
    palabras: new Set(palabrasNombre(p.nombres)),
    grado: p.grado,
    repartoId: p.reparto_id,
    nombre: `${p.grado} ${p.nombres}`,
    reparto: p.reparto
  }))
  const palabrasGrado = new Set(grados.rows.flatMap((g) => palabrasNombre(g.nombre)))
  // Las directorias con que se reconoce cada equipo (085): las propias del reparto y las generales
  // si el reparto es de la sede (ya las usa) o todavia no tiene propias. Asi FINANZAS de un comando
  // de afuera no se toma por la FINANZAS de la sede.
  const conGenerales = usaGenerales.rows[0].usa
  const catalogo = directorias.filter(
    (d) => d.repartoId === repartoId || (d.repartoId == null && conGenerales)
  )
  return filas.map((f) => {
    // Sin directoria en el archivo, la seccion puede ser la unidad ("EDUCACION MILITAR", 085)
    const lugar = f.ubicacion
      ? directoriaDe(f.ubicacion, f.area, catalogo)
      : directoriaDe(f.area, null, catalogo)
    const buscado: ReturnType<typeof buscarResponsable> = f.cedula
      ? { cedula: f.cedula, dudoso: false, candidatos: [] }
      : f.responsable
        ? buscarResponsable(f.responsable, personas, palabrasGrado, repartoId)
        : { cedula: null, dudoso: false, candidatos: [] }
    return {
      ...f,
      responsableCedula: buscado.cedula,
      candidatos: buscado.candidatos,
      responsableDudoso: buscado.dudoso,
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
    seccion_id: f.seccionId,
    usuario: f.usuario,
    correo: f.correo,
    tipo: f.tipo,
    propiedad: f.propiedad,
    conexion: f.conexion,
    directorio_activo: f.directorioActivo,
    tag_ocs: f.tag,
    candidatos: f.candidatos,
    responsable_dudoso: f.responsableDudoso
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
              responsable_texto, otro_reparto, custodio_distinto, de_baja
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
      responsableTexto: f.responsable_texto,
      otroReparto: f.otro_reparto,
      custodioDistinto: f.custodio_distinto,
      deBaja: f.de_baja
    }))
  }
}

// mover: pasar al reparto de la carga los equipos que estan en otro (071)
// Aplica la carga con las directorias que decidio el administrador para las unidades del archivo
// (085): las nuevas se crean como propias del reparto
export async function aplicarInventario(
  carga: number,
  mover: boolean,
  directorias: DirectoriaDeUnidad[]
): Promise<VistaPreviaInventario> {
  const { rows } = await pool.query<{ v: VistaPreviaInventario }>(
    'SELECT aplicar_inventario($1, $2, $3) AS v',
    [carga, mover, JSON.stringify(directorias)]
  )
  return rows[0].v
}

// Lo que hay que decidir antes de aplicar (085): responsables por confirmar, unidades que no son una
// directoria conocida (con su abreviatura propuesta) y las directorias que se pueden elegir: las
// propias del reparto y las generales
export async function revisarCargaInventario(carga: number): Promise<RevisionCargaInventario> {
  const [revision, directorias] = await Promise.all([
    pool.query<{
      r: Omit<RevisionCargaInventario, 'directorias' | 'unidades'> & {
        unidades: { texto: string; filas: number }[]
      }
    }>('SELECT revisar_carga_inventario($1) AS r', [carga]),
    pool.query<{ id: number; nombre: string; propia: boolean }>(
      `SELECT d.id, d.nombre, d.reparto_id IS NOT NULL AS propia
       FROM directorias d JOIN cargas_inventario c ON c.id = $1
       WHERE d.reparto_id IS NULL OR d.reparto_id = c.reparto_id
       ORDER BY d.reparto_id IS NULL, d.nombre`,
      [carga]
    )
  ])
  const r = revision.rows[0].r
  return {
    ...r,
    unidades: r.unidades.map((u) => ({ ...u, propuesta: abreviarUnidad(u.texto) })),
    directorias: directorias.rows
  }
}

// Cuantos equipos en uso tiene cada reparto, tambien los que no tienen ninguno (2026-12-10)
export async function parqueDeRepartos(): Promise<ParqueDeReparto[]> {
  const { rows } = await pool.query<ParqueDeReparto>(
    `SELECT r.id, r.nombre, count(e.id)::int AS equipos
     FROM repartos r LEFT JOIN equipos e ON e.reparto_id = r.id AND e.estado = 'ACTIVO'
     GROUP BY r.id, r.nombre ORDER BY r.nombre`
  )
  return rows
}

// Elige el responsable de una fila por confirmar, o lo deja sin responsable (null)
export async function elegirResponsableInventario(
  carga: number,
  fila: number,
  cedula: string | null
): Promise<void> {
  await pool.query('SELECT elegir_responsable_inventario($1, $2, $3)', [carga, fila, cedula])
}

// Un reparto que todavia no esta (071). Si ya existe, devuelve el mismo.
export async function crearReparto(nombre: string): Promise<ItemEscalafon> {
  const { rows } = await pool.query<{ id: number }>('SELECT crear_reparto($1) AS id', [nombre])
  const reparto = await pool.query<ItemEscalafon>('SELECT id, nombre FROM repartos WHERE id = $1', [
    rows[0].id
  ])
  return reparto.rows[0]
}

export async function descartarInventario(carga: number): Promise<void> {
  await pool.query('SELECT descartar_inventario($1)', [carga])
}

// Los datos por los que se busca un equipo en todas las pantallas (071), con el patron en $1 ya en
// MAYUSCULAS y entre %. macParam: el parametro con la MAC sin separadores (o null), asi se encuentra
// escrita con dos puntos, con guiones o seguida.
const coincide = (macParam: string): string => `(
  e.codigo LIKE $1 OR e.codigo_tic LIKE $1 OR upper(e.serial) LIKE $1 OR upper(e.mac) LIKE $1
  OR mac_limpia(e.mac) LIKE '%' || ${macParam}::text || '%' OR e.ip LIKE $1
  OR upper(e.nombre) LIKE $1 OR upper(e.usuario) LIKE $1 OR upper(e.correo) LIKE $1
  OR e.tag_ocs LIKE $1 OR e.responsable_cedula LIKE $1 OR upper(e.responsable_texto) LIKE $1
  OR upper(custodio_equipo(e)) LIKE $1)`
const patronDe = (texto: string): string => `%${texto.trim().toUpperCase()}%`

// Consulta de equipos: por cualquiera de esos datos y por reparto.
// Sin texto trae todos (2026-11-10: la pantalla los muestra al abrir). responsable: 'con' solo los
// que tienen la cedula de su responsable vinculada, 'sin' los que no. Hasta 3.000, por directoria.
export async function buscarEquipos(
  texto: string,
  repartoId: number | null,
  responsable: 'con' | 'sin' | null
): Promise<Equipo[]> {
  const { rows } = await pool.query(
    `${SELECCION}
     WHERE ($1::text = '%%' OR ${coincide('$4')})
       AND ($2::int IS NULL OR e.reparto_id = $2)
       AND ($3::text IS NULL OR ($3 = 'con') = (e.responsable_cedula IS NOT NULL))
     ORDER BY d.nombre NULLS LAST, s.nombre NULLS LAST, e.id
     LIMIT 3000`,
    [patronDe(texto), repartoId, responsable, macBuscada(texto)]
  )
  return rows.map(aEquipo)
}

// Altas (fase 2): los equipos activos a cargo de una persona, para elegir el que trae (desde el
// 2026-11-10 se elige en "Equipo del problema" y se llena el codigo del bien solo)
export async function equiposDePersona(cedula: string): Promise<Equipo[]> {
  const { rows } = await pool.query(
    `${SELECCION} WHERE e.responsable_cedula = $1 AND e.estado = 'ACTIVO' ORDER BY e.codigo`,
    [cedula]
  )
  return rows.map(aEquipo)
}

// Altas: el equipo de un codigo escrito a mano o escaneado (para decir de quien es); null si no
// esta en el inventario
export async function equipoPorCodigo(codigo: string): Promise<Equipo | null> {
  // El codigo del bien o el codigo TIC (043)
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

// Los codigos de un equipo para buscar sus tickets: el del bien (si lo tiene) y el TIC (043)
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

// Formatos de archivo guardados (035): a que titulo va cada dato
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
// activos, por los mismos datos del panel. Hasta 20.
export async function buscarEquiposParaTicket(texto: string): Promise<Equipo[]> {
  const { rows } = await pool.query(
    `${SELECCION}
     WHERE e.estado = 'ACTIVO' AND ${coincide('$2')}
     ORDER BY e.codigo NULLS LAST, e.id
     LIMIT 20`,
    [patronDe(texto), macBuscada(texto)]
  )
  return rows.map(aEquipo)
}

// Seleccion en Altas: filtros de ubicacion y paginas, sin exigir conocer un codigo.
export async function paginaEquiposParaTicket(
  consulta: ConsultaEquipoTicket
): Promise<PaginaEquipoTicket> {
  const cliente = await pool.connect()
  const texto = consulta.texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  const palabras = texto.split(/\s+/).filter(Boolean)
  const origen = `FROM equipos e
    JOIN repartos r ON r.id = e.reparto_id
    LEFT JOIN directorias d ON d.id = e.directoria_id
    LEFT JOIN secciones s ON s.id = e.seccion_id`
  // Cada palabra puede estar en otra parte del nombre o de la descripcion. strpos trata
  // los signos del texto como caracteres literales, no como comodines de una consulta.
  const filtro = `WHERE e.estado = 'ACTIVO'
    AND NOT EXISTS (
      SELECT 1 FROM unnest($1::text[]) AS termino(palabra)
      WHERE strpos(translate(lower(concat_ws(' ',
        e.codigo, e.codigo_tic, e.serial, e.ip, e.mac, e.nombre, e.marca, e.modelo,
        -- La MAC tambien con guiones y seguida (071)
        mac_limpia(e.mac), replace(e.mac, ':', '-'), e.usuario, e.tag_ocs, e.correo, e.tipo,
        e.responsable_cedula, custodio_equipo(e), e.responsable_texto,
        e.ubicacion, e.area, r.nombre, d.nombre, s.nombre
      )), 'áéíóúüñ', 'aeiouun'), termino.palabra) = 0
    )
    AND ($2::int IS NULL OR e.reparto_id = $2)
    AND ($3::int IS NULL OR e.directoria_id = $3)
    AND ($4::int IS NULL OR e.seccion_id = $4)`
  let parametros = [palabras, consulta.repartoId, consulta.directoriaId, consulta.seccionId]
  try {
    await cliente.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
    await cliente.query("SET LOCAL statement_timeout='15s'")
    const contar = (): Promise<QueryResult<{ total: string; repartos: string[] }>> =>
      cliente.query<{ total: string; repartos: string[] }>(
        `SELECT count(*) AS total,
          COALESCE(array_agg(DISTINCT r.nombre::text ORDER BY r.nombre::text), '{}'::text[]) AS repartos
         ${origen} ${filtro}`,
        parametros
      )
    let conteo = await contar()
    let ampliada = false
    // Solo ampliar una busqueda escrita, cuando ninguno de los equipos cumple los filtros.
    // La misma transaccion conserva una imagen coherente para conteos y paginacion.
    if (
      Number(conteo.rows[0].total) === 0 &&
      texto.length >= 2 &&
      [consulta.repartoId, consulta.directoriaId, consulta.seccionId].some((id) => id !== null)
    ) {
      parametros = [palabras, null, null, null]
      conteo = await contar()
      ampliada = true
    }
    const total = Number(conteo.rows[0].total)
    const pagina = Math.min(consulta.pagina, Math.max(1, Math.ceil(total / 20)))
    const { rows } = await cliente.query(
      `${SELECCION} ${filtro}
       ORDER BY CASE WHEN lower(e.codigo_tic) = $6 OR lower(e.codigo) = $6
          OR e.responsable_cedula = $6 OR e.tag_ocs = $6 OR lower(e.serial) = $6 THEN 0 ELSE 1 END,
         r.nombre, d.nombre NULLS LAST, s.nombre NULLS LAST, e.codigo_tic, e.id
       LIMIT 20 OFFSET $5`,
      [...parametros, (pagina - 1) * 20, texto]
    )
    await cliente.query('COMMIT')
    return {
      equipos: rows.map(aEquipo),
      total,
      pagina,
      ampliada,
      repartosEncontrados: conteo.rows[0].repartos
    }
  } catch (error) {
    await cliente.query('ROLLBACK')
    throw error
  } finally {
    cliente.release()
  }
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

// Panel de equipos (migraciones 041 y 042): tecnicos y administradores

// La lista del panel: por codigo, serie, MAC, IP, nombre del equipo, TAG, usuario, correo o custodio,
// y por situacion. Los reportes necesitan todos los registros; la pantalla usa paginaDelParque.
export async function equiposDelPanel(
  texto: string,
  situacion: SituacionEquipo | null
): Promise<Equipo[]> {
  const { rows } = await pool.query(
    `${SELECCION}
     WHERE ($1 = '%%' OR ${coincide('$3')})
       AND ($2::text IS NULL OR situacion_equipo(e) = $2)
     ORDER BY e.actualizado_en DESC, e.id DESC`,
    [patronDe(texto), situacion, macBuscada(texto)]
  )
  return rows.map(aEquipo)
}

export async function paginaDelParque(
  consulta: ConsultaParque,
  exportar = false
): Promise<PaginaParque> {
  const cliente = await pool.connect()
  const tamano = 50
  const grupos = new Map(CAMPOS_COMPONENTE.map((campo) => [campo, new Map<string, number>()]))
  let totalConsulta = 0,
    totalFiltrados = 0
  let ids: number[] = []
  const ultimos: number[] = []
  const inicio = Date.now()
  try {
    await cliente.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
    await cliente.query("SET LOCAL statement_timeout='30s'")
    await cliente.query(
      `DECLARE parque_cursor NO SCROLL CURSOR FOR
      SELECT e.id,e.procesador,e.memoria,e.almacenamiento,e.sistema FROM equipos e
      WHERE ($1 = '%%' OR ${coincide('$4')}
        OR e.procesador ILIKE $1 OR e.memoria ILIKE $1 OR e.almacenamiento ILIKE $1 OR e.sistema ILIKE $1)
      AND (($2::text IS NULL AND e.estado <> 'BAJA') OR situacion_equipo(e)=$2)
      AND ($3::int IS NULL OR e.reparto_id = $3)
      ORDER BY e.actualizado_en DESC,e.id DESC`,
      [patronDe(consulta.texto), consulta.situacion, consulta.repartoId, macBuscada(consulta.texto)]
    )
    for (;;) {
      const { rows } = await cliente.query('FETCH FORWARD 500 FROM parque_cursor')
      if (!rows.length) break
      if (Date.now() - inicio > 60000)
        throw new Error('La consulta es demasiado amplia. Use una búsqueda para reducirla.')
      for (const fila of rows) {
        totalConsulta++
        const equipo = fila as Pick<Equipo, 'procesador' | 'memoria' | 'almacenamiento' | 'sistema'>
        for (const campo of CAMPOS_COMPONENTE) {
          const valor = componenteDe(equipo, campo),
            grupo = grupos.get(campo)!
          grupo.set(valor, (grupo.get(valor) ?? 0) + 1)
        }
        if (
          consulta.componente &&
          componenteDe(equipo, consulta.componente.campo) !== consulta.componente.valor
        )
          continue
        if (exportar || Math.floor(totalFiltrados / tamano) + 1 === consulta.pagina)
          ids.push(fila.id)
        totalFiltrados++
        ultimos.push(fila.id)
        if (ultimos.length > tamano) ultimos.shift()
      }
    }
    const pagina = Math.min(consulta.pagina, Math.max(1, Math.ceil(totalFiltrados / tamano)))
    if (!exportar && pagina !== consulta.pagina)
      ids = ultimos.slice(-(((totalFiltrados - 1) % tamano) + 1))
    const { rows } = await cliente.query(
      `${SELECCION} WHERE e.id=ANY($1::int[]) ORDER BY array_position($1::int[],e.id)`,
      [ids]
    )
    await cliente.query('COMMIT')
    return {
      equipos: rows.map(aEquipo),
      totalConsulta,
      totalFiltrados,
      pagina,
      grupos: CAMPOS_COMPONENTE.map((campo) => ({
        campo,
        filas: [...grupos.get(campo)!]
          .map(([nombre, cantidad]) => ({ nombre, cantidad }))
          .sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre, 'es'))
      }))
    }
  } catch (err) {
    await cliente.query('ROLLBACK')
    throw err
  } finally {
    cliente.release()
  }
}

// Las cifras del panel, de todos los repartos o de uno (071)
export async function resumenEquipos(repartoId: number | null): Promise<ResumenEquipos> {
  const { rows } = await pool.query<{ situacion: SituacionEquipo; n: number }>(
    `SELECT situacion_equipo(e) AS situacion, count(*)::int AS n FROM equipos e
     WHERE $1::int IS NULL OR e.reparto_id = $1 GROUP BY 1`,
    [repartoId]
  )
  const resumen: ResumenEquipos = {
    total: 0,
    'CON RESPONSABLE': 0,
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

// Los equipos de una lista de numeros, en ese orden (para los reportes)
export async function equiposPorIds(ids: number[]): Promise<Equipo[]> {
  const { rows } = await pool.query(`${SELECCION} WHERE e.id = ANY($1)`, [ids])
  const porId = new Map(rows.map((f) => [f.id as number, aEquipo(f)]))
  return ids.flatMap((id) => porId.get(id) ?? [])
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

// Devuelve el numero del movimiento (el del acta)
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
