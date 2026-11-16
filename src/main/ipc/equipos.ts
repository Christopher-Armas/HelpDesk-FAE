import { BrowserWindow, dialog } from 'electron'
import { hostname } from 'os'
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
  type VistaPreviaPlantilla,
  type CargaInventarioPreparada,
  type Equipo,
  type EventoEquipo,
  type TicketConsulta,
  type VistaPreviaInventario
} from '../../shared/tipos'
import {
  aplicarInventario,
  asignarResponsable,
  buscarEquipos,
  codigosDeEquipo,
  cruzarResponsables,
  descartarInventario,
  buscarEquiposParaTicket,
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
  catalogosPlantilla,
  cargarPlantilla,
  movimientoPorId
} from '../datos/equipos'
import { actaPdf } from '../reportes'
import { generarPlantilla, leerPlantilla } from '../plantillaEquiposExcel'
import { revisarPlantilla, type FilaPlantilla } from '../../shared/plantillaEquipos'
import { ticketsDeEquipo } from '../datos/consulta'
import { leerArchivoInventario, type LecturaInventario } from '../inventarioExcel'
import { EXTENSIONES_TABLA } from '../tablaExcel'
import { pool } from '../db'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, exigirSesion, obtenerSesion } from '../sesion'

// Control de equipos (migraciones 033, 035 a 037): solo para el administrador, menos lo que usa
// Altas (los equipos de la persona, de quién es un código, buscar otro equipo y registrar uno nuevo)
function entero(valor: unknown, que: string): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Falta ${que}.`)
  return n
}

// El archivo elegido queda aquí mientras el administrador relaciona sus columnas: así la pantalla
// no tiene que volver a mandar todas las filas
let leido: LecturaInventario | null = null

// Los títulos con un nombre para las columnas que no lo tienen
function titulosCompletos(l: LecturaInventario): string[] {
  const columnas = Math.max(l.titulos.length, ...l.datos.slice(0, 200).map((f) => f.length))
  return Array.from({ length: columnas }, (_, i) => l.titulos[i]?.trim() || `Columna ${i + 1}`)
}

// El mapeo como llega de la pantalla: solo datos conocidos y números de columna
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

// Panel de equipos (041 y 042): quién lo hizo, como se anota en cada movimiento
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

// La ficha como llega de la pantalla: solo texto corto y números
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

// La plantilla revisada sin errores queda aquí hasta que el administrador la carga
let plantillaRevisada: { archivo: string; filas: FilaPlantilla[] } | null = null

export function registrarIpcEquipos(): void {
  // Plantilla de equipos (paso 3): solo el administrador. Descargar la plantilla vacía, con las
  // listas de la base; devuelve dónde se guardó, o null si se cancela.
  manejar('plantilla-equipos:descargar', async (e): Promise<string | null> => {
    exigirAdministrador()
    const opciones: Electron.SaveDialogOptions = {
      title: 'Guardar la plantilla de equipos',
      defaultPath: 'Plantilla de equipos HelpDesk.xlsx',
      filters: [{ name: 'Excel', extensions: ['xlsx'] }]
    }
    const ventana = BrowserWindow.fromWebContents(e.sender)
    const { canceled, filePath } = ventana
      ? await dialog.showSaveDialog(ventana, opciones)
      : await dialog.showSaveDialog(opciones)
    if (canceled || !filePath) return null
    const cat = await catalogosPlantilla()
    try {
      await generarPlantilla(filePath, {
        repartos: cat.repartos.map((r) => r.nombre),
        directorias: cat.directorias.map((d) => ({
          nombre: d.nombre,
          secciones: d.secciones.map((s) => s.nombre)
        })),
        ubicaciones: cat.ubicaciones.map((u) => u.nombre)
      })
    } catch (err) {
      const codigo = (err as NodeJS.ErrnoException).code
      if (codigo === 'EBUSY' || codigo === 'EPERM' || codigo === 'EACCES') {
        throw new Error(
          'No se pudo guardar: ese archivo está abierto en Excel. Ciérrelo o guarde con otro nombre.'
        )
      }
      throw err
    }
    return filePath
  })

  // Elegir la plantilla llenada y revisarla toda. Si hay errores, no queda nada para cargar.
  // null si se cancela.
  manejar('plantilla-equipos:revisar', async (e): Promise<VistaPreviaPlantilla | null> => {
    exigirAdministrador()
    plantillaRevisada = null
    const opciones: Electron.OpenDialogOptions = {
      title: 'Elegir la plantilla de equipos llenada',
      filters: [{ name: 'Excel', extensions: ['xlsx'] }],
      properties: ['openFile']
    }
    const ventana = BrowserWindow.fromWebContents(e.sender)
    const eleccion = ventana
      ? await dialog.showOpenDialog(ventana, opciones)
      : await dialog.showOpenDialog(opciones)
    if (eleccion.canceled || !eleccion.filePaths[0]) return null

    const tabla = await leerPlantilla(eleccion.filePaths[0])
    const { validas, errores } = revisarPlantilla(
      tabla.datos,
      tabla.primeraFilaDatos,
      await catalogosPlantilla()
    )
    if (validas.length === 0 && errores.length === 0) {
      throw new Error(
        'La plantilla no tiene equipos: llene al menos una fila debajo de los títulos.'
      )
    }
    if (errores.length === 0) plantillaRevisada = { archivo: tabla.archivo, filas: validas }
    const porReparto = new Map<string, number>()
    for (const f of validas) porReparto.set(f.reparto, (porReparto.get(f.reparto) ?? 0) + 1)
    return {
      archivo: tabla.archivo,
      total: errores.length === 0 ? validas.length : 0,
      porReparto: [...porReparto].map(([reparto, equipos]) => ({ reparto, equipos })),
      muestra: validas.slice(0, 100).map((f) => ({
        fila: f.fila,
        codigo: f.ficha.codigo,
        serial: f.ficha.serial,
        nombre: f.ficha.nombre,
        tipo: f.ficha.tipo,
        reparto: f.reparto,
        custodio: f.custodioTexto
      })),
      errores: errores.slice(0, MAX_ERRORES_ESCALAFON),
      totalErrores: errores.length
    }
  })

  // Cargar la plantilla revisada: todo o nada. Devuelve cuántos equipos se ingresaron.
  manejar('plantilla-equipos:cargar', async (): Promise<number> => {
    exigirAdministrador()
    if (!plantillaRevisada) throw new Error('Vuelva a elegir la plantilla.')
    const { archivo, filas } = plantillaRevisada
    const n = await cargarPlantilla(filas, archivo, quienEs(), hostname())
    plantillaRevisada = null
    return n
  })

  // Panel de equipos: lo usan técnicos y administradores (basta con haber entrado)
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
  manejar('panel-equipos:resumen', (): Promise<ResumenEquipos> => {
    exigirSesion()
    return resumenEquipos()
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
      // Dar de baja, solo el administrador (decisión de Christopher, 2026-11-16)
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
  // Acta de entrega-recepción de un movimiento (paso 4): devuelve dónde se guardó el PDF, o null
  manejar('panel-equipos:acta', async (e, movimiento: unknown): Promise<string | null> => {
    exigirSesion()
    const { movimiento: m, equipoId } = await movimientoPorId(entero(movimiento, 'el movimiento'))
    return actaPdf(BrowserWindow.fromWebContents(e.sender), m, await equipoPorId(equipoId))
  })
  manejar('panel-equipos:movimientos', (_e, id: unknown): Promise<MovimientoEquipo[]> => {
    exigirSesion()
    return movimientosEquipo(entero(id, 'el equipo'))
  })
  // Elegir el archivo del inventario y leerlo. Devuelve sus columnas con ejemplos y la relación
  // sugerida (la de un formato guardado que encaje, o por los títulos). null si se cancela.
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
    const delFormato = aplicarFormato(titulos, await listarFormatos())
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
  // lista para revisar. Si se pide, guarda la relación como formato con ese nombre.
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

  manejar('equipos:aplicar', async (_e, carga: unknown): Promise<VistaPreviaInventario> => {
    exigirAdministrador()
    const resumen = await aplicarInventario(entero(carga, 'la carga'))
    leido = null
    return resumen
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
  // El equipo del solicitante en Altas: lo usan también los técnicos (basta con haber entrado)
  manejar('equipos:de-persona', (_e, cedula: unknown): Promise<Equipo[]> => {
    exigirSesion()
    const c = String(cedula ?? '').trim()
    const revision = revisarCedula(c)
    if (!revision.valida) throw new Error(revision.motivo)
    return equiposDePersona(c)
  })
  // Buscar otro equipo desde Altas (también los técnicos). Al menos 2 letras o cifras.
  manejar('equipos:buscar-para-ticket', (_e, texto: unknown): Promise<Equipo[]> => {
    exigirSesion()
    const t = String(texto ?? '')
      .trim()
      .slice(0, 60)
    return t.length < 2 ? Promise.resolve([]) : buscarEquiposParaTicket(t)
  })
  // Registrar desde Altas un equipo que no está en el inventario (también los técnicos, 037)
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
      'mac'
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
  // Altas (de la oficina, 2026-11-09): de quién es un código escrito o escaneado a mano. También
  // el técnico. Solo lee. (Los equipos de la persona están arriba, en "equipos:de-persona".)
  manejar('equipos:por-codigo', (_e, equipo: unknown): Promise<Equipo | null> => {
    exigirSesion()
    const c = normalizarCodigo(String(equipo ?? ''))
    return c ? equipoPorCodigo(c.slice(0, 30)) : Promise.resolve(null)
  })
  // Los tickets se unen con el equipo por su código del bien (022): sin código, no hay tickets
  manejar('equipos:tickets', async (_e, equipo: unknown): Promise<TicketConsulta[]> => {
    exigirAdministrador()
    const codigos = await codigosDeEquipo(entero(equipo, 'el equipo'))
    return codigos.length ? ticketsDeEquipo(codigos) : []
  })
}
