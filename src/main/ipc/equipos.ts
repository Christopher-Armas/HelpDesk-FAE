import { BrowserWindow, dialog } from 'electron'
import { hostname } from 'os'
import type { ConsultaEquipoTicket, PaginaEquipoTicket } from '../../shared/seleccionEquipo'
import { revisarCedula } from '../../shared/cedula'
import {
  DATOS_EQUIPO,
  ajustarMapeo,
  normalizarCodigo,
  aplicarFormato,
  formatoDeMapeo,
  problemaDeMapeo,
  revisarInventario,
  sugerirMapeo,
  type DatoEquipo,
  type MapeoInventario
} from '../../shared/inventario'
import {
  MAX_ERRORES_ESCALAFON,
  SITUACIONES_EQUIPO,
  type ArchivoInventario,
  type CustodioNuevo,
  type FichaEquipoDatos,
  type ItemEscalafon,
  type MovimientoEquipo,
  type ResumenEquipos,
  type SituacionEquipo,
  type TipoMovimiento,
  type CargaInventarioPreparada,
  type Equipo,
  type EventoEquipo,
  type TicketConsulta,
  type VistaPreviaInventario
} from '../../shared/tipos'
import {
  aplicarInventario,
  elegirResponsableInventario,
  parqueDeRepartos,
  revisarCargaInventario,
  asignarResponsable,
  buscarEquipos,
  catalogoDirectorias,
  codigosDeEquipo,
  crearReparto,
  cruzarResponsables,
  descartarInventario,
  buscarEquiposParaTicket,
  paginaEquiposParaTicket,
  equipoPorCodigo,
  equiposDePersona,
  registrarEquipo,
  equiposSinResponsable,
  guardarFormato,
  historialEquipo,
  listarFormatos,
  prepararInventario,
  agregarUbicacion,
  editarEquipo,
  equipoPorId,
  equiposDelPanel,
  ingresarEquipo,
  listarUbicaciones,
  moverEquipo,
  movimientosEquipo,
  resumenEquipos,
  movimientoPorId,
  equiposPorIds
} from '../datos/equipos'
import { actaPdf, equiposExcel, equiposPdf, plantillaParqueExcel } from '../reportes'
import { COLUMNAS_PARQUE } from '../../shared/plantillaEquipos'
import { ticketsDeEquipo } from '../datos/consulta'
import { leerArchivoInventario, type LecturaInventario } from '../inventarioExcel'
import { EXTENSIONES_TABLA } from '../tablaExcel'
import { pool } from '../db'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, exigirMaestro, exigirSesion, obtenerSesion } from '../sesion'
import { paginaDelParque } from '../datos/equipos'
import {
  CAMPOS_COMPONENTE,
  TITULOS_COMPONENTE,
  type ConsultaParque,
  type FiltroComponente
} from '../../shared/parqueInformatico'
import type {
  DirectoriaDeUnidad,
  ParqueDeReparto,
  RevisionCargaInventario
} from '../../shared/tipos'

// Control de equipos (migraciones 033, 035 a 037): solo para el administrador, menos lo que usa
// Altas (los equipos de la persona, de quien es un codigo, buscar otro equipo y registrar uno nuevo)
function entero(valor: unknown, que: string): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Falta ${que}.`)
  return n
}

// El archivo elegido queda aqui mientras el administrador relaciona sus columnas: asi la pantalla
// no tiene que volver a mandar todas las filas
let leido: LecturaInventario | null = null

// Los titulos con un nombre para las columnas que no lo tienen
function titulosCompletos(l: LecturaInventario): string[] {
  const columnas = Math.max(l.titulos.length, ...l.datos.slice(0, 200).map((f) => f.length))
  return Array.from({ length: columnas }, (_, i) => l.titulos[i]?.trim() || `Columna ${i + 1}`)
}

// La plantilla del HelpDesk se reconoce sola, sin guardarla como formato
const TITULOS_PARQUE = COLUMNAS_PARQUE.map((c) => c.titulo)
const FORMATO_PARQUE = {
  nombre: 'Plantilla del HelpDesk',
  mapeo: formatoDeMapeo(TITULOS_PARQUE, sugerirMapeo(TITULOS_PARQUE))
}

// El mapeo como llega de la pantalla: solo datos conocidos y numeros de columna
function mapeoValido(valor: unknown, columnas: number): MapeoInventario {
  const mapeo: MapeoInventario = {}
  const conocidos = new Set<string>(DATOS_EQUIPO.map((d) => d.dato))
  if (valor && typeof valor === 'object') {
    for (const [dato, i] of Object.entries(valor as Record<string, unknown>)) {
      if (conocidos.has(dato) && i !== null && i !== undefined) {
        mapeo[dato as DatoEquipo] = Number(i)
      }
    }
  }
  const problema = problemaDeMapeo(mapeo, columnas)
  if (problema) throw new Error(problema)
  return mapeo
}

// Panel de equipos (041 y 042): quien lo hizo, como se anota en cada movimiento
function quienEs(): string {
  const sesion = obtenerSesion()
  return sesion?.nombre || sesion?.usuario || 'SIN NOMBRE'
}

const texto = (valor: unknown, maximo: number): string =>
  String(valor ?? '')
    .trim()
    .slice(0, maximo)

const enteroONulo = (valor: unknown, que: string): number | null =>
  valor === null || valor === undefined || valor === '' ? null : entero(valor, que)

// La ficha como llega de la pantalla: solo texto corto y numeros
function fichaValida(valor: unknown): FichaEquipoDatos {
  const f = (valor && typeof valor === 'object' ? valor : {}) as Record<string, unknown>
  const propiedad = texto(f.propiedad, 13) || 'INSTITUCIONAL'
  if (propiedad !== 'INSTITUCIONAL' && propiedad !== 'PERSONAL') {
    throw new Error('Propiedad no válida.')
  }
  return {
    codigo: texto(f.codigo, 30),
    serial: texto(f.serial, 80),
    nombre: texto(f.nombre, 120),
    usuario: texto(f.usuario, 100),
    correo: texto(f.correo, 150),
    tipo: texto(f.tipo, 30),
    propiedad,
    marca: texto(f.marca, 80),
    modelo: texto(f.modelo, 120),
    mac: texto(f.mac, 30),
    ip: texto(f.ip, 45),
    almacenamiento: texto(f.almacenamiento, 60),
    memoria: texto(f.memoria, 60),
    procesador: texto(f.procesador, 120),
    sistema: texto(f.sistema, 120),
    conexion: texto(f.conexion, 7),
    directorioActivo: texto(f.directorioActivo, 9),
    repartoId: enteroONulo(f.repartoId, 'el reparto'),
    directoriaId: enteroONulo(f.directoriaId, 'la directoría'),
    seccionId: enteroONulo(f.seccionId, 'la sección')
  }
}

function custodioValido(valor: unknown): CustodioNuevo {
  const c = (valor && typeof valor === 'object' ? valor : {}) as Record<string, unknown>
  if (c.cedula !== undefined) {
    const cedula = texto(c.cedula, 10)
    const revision = revisarCedula(cedula)
    if (!revision.valida) throw new Error(revision.motivo)
    return { cedula }
  }
  if (c.ubicacionId !== undefined) return { ubicacionId: entero(c.ubicacionId, 'el lugar') }
  const nombre = texto(c.nombre, 150)
  if (!nombre) throw new Error('Elija el custodio del equipo.')
  return { nombre, repartoId: enteroONulo(c.repartoId, 'el reparto') }
}

const MOVIMIENTOS: TipoMovimiento[] = [
  'CAMBIO DE CUSTODIO',
  'A BODEGA',
  'A REPARACIÓN',
  'REPARADO',
  'BAJA'
]

export function registrarIpcEquipos(): void {
  manejar('panel-equipos:pagina', async (_e, valor: unknown) => {
    exigirSesion()
    const sesion = obtenerSesion()
    const p = valor as ConsultaParque | null
    if (
      !p ||
      typeof p.texto !== 'string' ||
      p.texto.length > 100 ||
      !Number.isSafeInteger(p.pagina) ||
      p.pagina < 1 ||
      (p.repartoId !== null && (!Number.isSafeInteger(p.repartoId) || p.repartoId <= 0)) ||
      (p.situacion !== null && !SITUACIONES_EQUIPO.includes(p.situacion)) ||
      (p.componente !== null &&
        (!p.componente ||
          !CAMPOS_COMPONENTE.includes(p.componente.campo) ||
          typeof p.componente.valor !== 'string' ||
          p.componente.valor.length > 100))
    ) {
      throw new Error('Los filtros del parque no son válidos.')
    }
    const resultado = await paginaDelParque(p)
    if (obtenerSesion() !== sesion) throw new Error('La sesión cambió. Vuelva a ingresar.')
    return resultado
  })
  // Informe de equipos en Excel (2026-11-16): los del panel con el filtro que se ve. Solo el
  // administrador, como los demas reportes. Devuelve donde se guardo, o null si se cancela.
  manejar(
    'panel-equipos:excel',
    async (
      e,
      busqueda: unknown,
      situacion: unknown,
      componente: unknown,
      repartoId: unknown
    ): Promise<string | null> => {
      exigirAdministrador()
      const s = SITUACIONES_EQUIPO.includes(situacion as SituacionEquipo)
        ? (situacion as SituacionEquipo)
        : null
      const b = texto(busqueda, 100)
      const r = enteroONulo(repartoId, 'el reparto')
      const c = (componente ?? null) as FiltroComponente | null
      if (
        c &&
        (!CAMPOS_COMPONENTE.includes(c.campo) ||
          typeof c.valor !== 'string' ||
          c.valor.length > 100)
      )
        throw new Error('Filtro de componente no válido.')
      const sesion = obtenerSesion()
      const lista = (
        await paginaDelParque(
          { texto: b, situacion: s, repartoId: r, componente: c, pagina: 1 },
          true
        )
      ).equipos
      const reparto = r
        ? (await pool.query<{ nombre: string }>('SELECT nombre FROM repartos WHERE id = $1', [r]))
            .rows[0]?.nombre
        : null
      if (obtenerSesion() !== sesion) throw new Error('La sesión cambió. Vuelva a ingresar.')
      const filtro = [
        s ? `Situación: ${s}` : 'Equipos en uso (sin los de baja)',
        reparto && `Reparto: ${reparto}`,
        b && `Búsqueda: ${b}`,
        c && `${TITULOS_COMPONENTE[c.campo]}: ${c.valor}`
      ]
        .filter(Boolean)
        .join('. ')
      return equiposExcel(BrowserWindow.fromWebContents(e.sender), lista, filtro)
    }
  )

  // Panel de equipos: lo usan tecnicos y administradores (basta con haber entrado)
  manejar(
    'panel-equipos:listar',
    (_e, busqueda: unknown, situacion: unknown): Promise<Equipo[]> => {
      exigirSesion()
      const s = SITUACIONES_EQUIPO.includes(situacion as SituacionEquipo)
        ? (situacion as SituacionEquipo)
        : null
      return equiposDelPanel(texto(busqueda, 100), s)
    }
  )
  manejar('panel-equipos:resumen', (_e, repartoId: unknown): Promise<ResumenEquipos> => {
    exigirSesion()
    return resumenEquipos(enteroONulo(repartoId, 'el reparto'))
  })
  manejar('panel-equipos:equipo', (_e, id: unknown): Promise<Equipo> => {
    exigirSesion()
    return equipoPorId(entero(id, 'el equipo'))
  })
  manejar('panel-equipos:ubicaciones', (): Promise<ItemEscalafon[]> => {
    exigirSesion()
    return listarUbicaciones()
  })
  manejar('panel-equipos:agregar-ubicacion', (_e, nombre: unknown): Promise<number> => {
    exigirSesion()
    return agregarUbicacion(texto(nombre, 80))
  })
  manejar('panel-equipos:ingresar', (_e, ficha: unknown, custodio: unknown): Promise<Equipo> => {
    exigirSesion()
    return ingresarEquipo(fichaValida(ficha), custodioValido(custodio), quienEs(), hostname())
  })
  manejar('panel-equipos:editar', (_e, id: unknown, ficha: unknown): Promise<Equipo> => {
    exigirSesion()
    return editarEquipo(entero(id, 'el equipo'), fichaValida(ficha), quienEs(), hostname())
  })
  manejar(
    'panel-equipos:mover',
    (_e, id: unknown, tipo: unknown, custodio: unknown, motivo: unknown): Promise<number> => {
      if (!MOVIMIENTOS.includes(tipo as TipoMovimiento)) throw new Error('Movimiento no válido.')
      // Dar de baja, solo el administrador
      if (tipo === 'BAJA') exigirAdministrador()
      else exigirSesion()
      return moverEquipo(
        entero(id, 'el equipo'),
        tipo as TipoMovimiento,
        tipo === 'CAMBIO DE CUSTODIO' ? custodioValido(custodio) : null,
        texto(motivo, 500),
        quienEs(),
        hostname()
      )
    }
  )
  // Eliminar del parque un equipo metido por error (078): solo el maestro, con motivo y sin tickets;
  // queda en equipos_eliminados
  manejar('panel-equipos:eliminar', async (_e, id: unknown, motivo: unknown): Promise<string> => {
    await exigirMaestro()
    const m = texto(motivo, 300)
    if (!m) throw new Error('Escriba el motivo para eliminar el equipo.')
    const { rows } = await pool.query<{ codigo: string }>(
      'SELECT eliminar_equipo($1, $2, $3) AS codigo',
      [entero(id, 'el equipo'), m, obtenerSesion()?.id]
    )
    return rows[0].codigo
  })
  // Acta de entrega-recepcion de un movimiento (paso 4): devuelve donde se guardo el PDF, o null
  manejar('panel-equipos:acta', async (e, movimiento: unknown): Promise<string | null> => {
    exigirSesion()
    const { movimiento: m, equipoId } = await movimientoPorId(entero(movimiento, 'el movimiento'))
    return actaPdf(BrowserWindow.fromWebContents(e.sender), m, await equipoPorId(equipoId))
  })
  // Reporte de equipos (Control de equipos): la pantalla filtra y manda los numeros de los equipos
  // y la linea que dice que lleva. Solo el administrador, como los demas reportes.
  const idsValidos = (valor: unknown): number[] => {
    if (!Array.isArray(valor) || valor.length > 20000)
      throw new Error('Lista de equipos no válida.')
    return valor.map((v) => entero(v, 'el equipo'))
  }
  manejar(
    'reportes:equipos',
    async (
      e,
      formato: unknown,
      ids: unknown,
      linea: unknown,
      columnas: unknown
    ): Promise<string | null> => {
      exigirAdministrador()
      const equipos = await equiposPorIds(idsValidos(ids))
      const ventana = BrowserWindow.fromWebContents(e.sender)
      const filtro = texto(linea, 300)
      // Las columnas elegidas (2026-11-17): columnasElegidas ignora lo que no es una columna
      const claves = Array.isArray(columnas)
        ? columnas.slice(0, 40).map((c) => texto(c, 30))
        : undefined
      return formato === 'pdf'
        ? equiposPdf(ventana, equipos, filtro, claves)
        : equiposExcel(ventana, equipos, filtro, claves)
    }
  )
  manejar('panel-equipos:movimientos', (_e, id: unknown): Promise<MovimientoEquipo[]> => {
    exigirSesion()
    return movimientosEquipo(entero(id, 'el equipo'))
  })
  // Elegir el archivo del inventario y leerlo. Devuelve sus columnas con ejemplos y la relacion
  // sugerida (la de un formato guardado que encaje, o por los titulos). null si se cancela.
  manejar('equipos:plantilla', async (e): Promise<string | null> => {
    exigirAdministrador()
    return plantillaParqueExcel(
      BrowserWindow.fromWebContents(e.sender),
      await catalogoDirectorias()
    )
  })
  manejar('equipos:abrir', async (e): Promise<ArchivoInventario | null> => {
    exigirAdministrador()
    const opciones: Electron.OpenDialogOptions = {
      title: 'Elegir el inventario (Excel o CSV)',
      filters: [{ name: 'Excel o CSV', extensions: EXTENSIONES_TABLA }],
      properties: ['openFile']
    }
    const ventana = BrowserWindow.fromWebContents(e.sender)
    const eleccion = ventana
      ? await dialog.showOpenDialog(ventana, opciones)
      : await dialog.showOpenDialog(opciones)
    if (eleccion.canceled || !eleccion.filePaths[0]) return null

    try {
      leido = await leerArchivoInventario(eleccion.filePaths[0])
    } catch (err) {
      leido = null
      throw new Error(`No se pudo leer el archivo: ${err instanceof Error ? err.message : err}`)
    }
    const titulos = titulosCompletos(leido)
    const conDatos = leido.datos.filter((f) => f.some((v) => String(v ?? '').trim()))
    const ejemplos = titulos.map((_, i) =>
      [...new Set(conDatos.map((f) => String(f[i] ?? '').trim()).filter(Boolean))].slice(0, 3)
    )
    const delFormato = aplicarFormato(titulos, [FORMATO_PARQUE, ...(await listarFormatos())])
    return {
      archivo: leido.archivo,
      titulos,
      ejemplos,
      filas: conDatos.length,
      mapeo: delFormato?.mapeo ?? ajustarMapeo(sugerirMapeo(titulos), leido.datos),
      formato: delFormato?.formato ?? null
    }
  })

  // Con las columnas ya relacionadas: revisar cada fila, buscar los responsables y dejar la carga
  // lista para revisar. Si se pide, guarda la relacion como formato con ese nombre.
  manejar(
    'equipos:preparar',
    async (
      _e,
      repartoId: unknown,
      mapeoPantalla: unknown,
      nombreFormato: unknown
    ): Promise<CargaInventarioPreparada> => {
      exigirAdministrador()
      if (!leido) throw new Error('Vuelva a elegir el archivo.')
      const reparto = entero(repartoId, 'el reparto')
      const { rows: r } = await pool.query<{ nombre: string }>(
        'SELECT nombre FROM repartos WHERE id = $1',
        [reparto]
      )
      if (!r[0]) throw new Error('Elija el reparto de los equipos.')
      const titulos = titulosCompletos(leido)
      const mapeo = mapeoValido(mapeoPantalla, titulos.length)

      const { validas, errores } = revisarInventario(
        leido.datos,
        mapeo,
        titulos,
        leido.primeraFilaDatos
      )
      if (validas.length === 0) {
        throw new Error(
          'Ninguna fila tiene con qué reconocer el equipo. Revise qué columna es el código del bien, la serie, la MAC o el nombre del equipo.'
        )
      }
      const nombre = String(nombreFormato ?? '')
        .trim()
        .slice(0, 80)
      if (nombre) await guardarFormato(nombre, formatoDeMapeo(titulos, mapeo))

      const conResponsable = await cruzarResponsables(validas, reparto)
      const { vistaPrevia, cambios } = await prepararInventario(
        leido.archivo,
        reparto,
        conResponsable,
        errores.length,
        obtenerSesion()?.usuario ?? 'administrador',
        hostname()
      )
      return {
        archivo: leido.archivo,
        formatoGuardado: nombre || null,
        reparto: r[0].nombre,
        vistaPrevia,
        cambios,
        errores: errores.slice(0, MAX_ERRORES_ESCALAFON),
        totalErrores: errores.length
      }
    }
  )

  // mover: el administrador confirmo pasar a este reparto los equipos que estan en otro (071)
  manejar(
    'equipos:aplicar',
    async (
      _e,
      carga: unknown,
      mover: unknown,
      directorias: unknown
    ): Promise<VistaPreviaInventario> => {
      exigirAdministrador()
      // Las directorias de las unidades del archivo (085): crear una con su nombre o usar una que ya
      // existe; lo demas no se toma
      const decididas: DirectoriaDeUnidad[] = (Array.isArray(directorias) ? directorias : [])
        .slice(0, 500)
        .map((d) => {
          const u = (d ?? {}) as Record<string, unknown>
          const directoriaId = Number(u.directoriaId)
          return {
            texto: texto(u.texto, 100),
            nombre: u.nombre ? texto(u.nombre, 10) : undefined,
            directoriaId:
              Number.isInteger(directoriaId) && directoriaId > 0 ? directoriaId : undefined
          }
        })
        .filter((d) => d.texto && (d.nombre || d.directoriaId))
      const resumen = await aplicarInventario(entero(carga, 'la carga'), mover === true, decididas)
      leido = null
      return resumen
    }
  )
  // Cuantos equipos tiene cada reparto, para los selectores de reparto de las pantallas de equipos
  manejar('equipos:parque-repartos', (): Promise<ParqueDeReparto[]> => {
    exigirSesion()
    return parqueDeRepartos()
  })
  // Lo que hay que decidir antes de aplicar: responsables por confirmar y directorias nuevas (085)
  manejar('equipos:revisar-carga', (_e, carga: unknown): Promise<RevisionCargaInventario> => {
    exigirAdministrador()
    return revisarCargaInventario(entero(carga, 'la carga'))
  })
  manejar(
    'equipos:elegir-responsable',
    (_e, carga: unknown, fila: unknown, cedula: unknown): Promise<void> => {
      exigirAdministrador()
      const c = cedula === null || cedula === undefined || cedula === '' ? null : texto(cedula, 10)
      return elegirResponsableInventario(entero(carga, 'la carga'), entero(fila, 'la fila'), c)
    }
  )
  // Un reparto que todavia no esta, desde la carga del parque informatico (071)
  manejar('equipos:crear-reparto', (_e, nombre: unknown): Promise<ItemEscalafon> => {
    exigirAdministrador()
    return crearReparto(texto(nombre, 150))
  })
  manejar('equipos:descartar', (_e, carga: unknown): Promise<void> => {
    exigirAdministrador()
    return descartarInventario(entero(carga, 'la carga'))
  })

  manejar(
    'equipos:buscar',
    (_e, texto: unknown, repartoId: unknown, responsable: unknown): Promise<Equipo[]> => {
      exigirAdministrador()
      return buscarEquipos(
        String(texto ?? '')
          .trim()
          .slice(0, 100),
        repartoId == null ? null : entero(repartoId, 'el reparto'),
        responsable === 'con' || responsable === 'sin' ? responsable : null
      )
    }
  )
  // El equipo del solicitante en Altas: lo usan tambien los tecnicos (basta con haber entrado)
  manejar('equipos:de-persona', (_e, cedula: unknown): Promise<Equipo[]> => {
    exigirSesion()
    const c = String(cedula ?? '').trim()
    const revision = revisarCedula(c)
    if (!revision.valida) throw new Error(revision.motivo)
    return equiposDePersona(c)
  })
  // Buscar otro equipo desde Altas (tambien los tecnicos). Al menos 2 letras o cifras.
  manejar('equipos:buscar-para-ticket', (_e, texto: unknown): Promise<Equipo[]> => {
    exigirSesion()
    const t = String(texto ?? '')
      .trim()
      .slice(0, 60)
    return t.length < 2 ? Promise.resolve([]) : buscarEquiposParaTicket(t)
  })
  manejar('equipos:elegir-para-ticket', async (_e, valor: unknown): Promise<PaginaEquipoTicket> => {
    exigirSesion()
    const sesion = obtenerSesion()
    const consulta = valor as ConsultaEquipoTicket | null
    if (
      !consulta ||
      typeof consulta.texto !== 'string' ||
      consulta.texto.length > 100 ||
      !Number.isSafeInteger(consulta.pagina) ||
      consulta.pagina < 1 ||
      consulta.pagina > 1000000 ||
      [consulta.repartoId, consulta.directoriaId, consulta.seccionId].some(
        (id) => id !== null && (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647)
      )
    )
      throw new Error('Los filtros de equipos no son válidos.')
    const resultado = await paginaEquiposParaTicket({ ...consulta, texto: consulta.texto.trim() })
    if (obtenerSesion() !== sesion) throw new Error('La sesión cambió. Vuelva a ingresar.')
    return resultado
  })
  // Registrar desde Altas un equipo que no esta en el inventario (tambien los tecnicos, 037)
  manejar('equipos:registrar', (_e, cedula: unknown, datos: unknown): Promise<Equipo> => {
    exigirSesion()
    const c = String(cedula ?? '').trim()
    const revision = revisarCedula(c)
    if (!revision.valida) throw new Error(revision.motivo)
    const campos = [
      'codigo',
      'serial',
      'nombre',
      'tipo',
      'propiedad',
      'marca',
      'modelo',
      'procesador',
      'memoria',
      'almacenamiento',
      'sistema',
      'ip',
      'mac',
      // De que reparto (inventario) es el equipo (054); vacio: el de la persona
      'reparto_id'
    ]
    const entrada = (datos && typeof datos === 'object' ? datos : {}) as Record<string, unknown>
    const limpios: Record<string, string> = {}
    for (const k of campos)
      limpios[k] = String(entrada[k] ?? '')
        .trim()
        .slice(0, 120)
    if (!['', 'INSTITUCIONAL', 'PERSONAL'].includes(limpios.propiedad)) {
      throw new Error('Propiedad no válida.')
    }
    if (!/^([1-9]\d{0,8})?$/.test(limpios.reparto_id)) throw new Error('Reparto no válido.')
    return registrarEquipo(c, limpios, hostname())
  })
  manejar('equipos:sin-responsable', (): Promise<Equipo[]> => {
    exigirAdministrador()
    return equiposSinResponsable()
  })
  manejar('equipos:asignar', (_e, equipo: unknown, cedula: unknown): Promise<void> => {
    exigirAdministrador()
    const c = String(cedula ?? '').trim()
    const revision = revisarCedula(c)
    if (!revision.valida) throw new Error(revision.motivo)
    return asignarResponsable(entero(equipo, 'el equipo'), c, hostname())
  })
  manejar('equipos:historial', (_e, equipo: unknown): Promise<EventoEquipo[]> => {
    exigirAdministrador()
    return historialEquipo(entero(equipo, 'el equipo'))
  })
  // Altas (de la oficina, 2026-11-09): de quien es un codigo escrito o escaneado a mano. Tambien
  // el tecnico. Solo lee. (Los equipos de la persona estan arriba, en "equipos:de-persona".)
  manejar('equipos:por-codigo', (_e, equipo: unknown): Promise<Equipo | null> => {
    exigirSesion()
    const c = normalizarCodigo(String(equipo ?? ''))
    return c ? equipoPorCodigo(c.slice(0, 30)) : Promise.resolve(null)
  })
  // Incluye tickets nuevos con codigo TIC y anteriores con codigo del bien.
  manejar('equipos:tickets', async (_e, equipo: unknown): Promise<TicketConsulta[]> => {
    exigirAdministrador()
    const codigos = await codigosDeEquipo(entero(equipo, 'el equipo'))
    return codigos.length ? ticketsDeEquipo(codigos) : []
  })
}
