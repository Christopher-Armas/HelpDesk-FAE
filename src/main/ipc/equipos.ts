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
  type ArchivoInventario,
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
  codigoDeEquipo,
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
  prepararInventario
} from '../datos/equipos'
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

export function registrarIpcEquipos(): void {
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
    const codigo = await codigoDeEquipo(entero(equipo, 'el equipo'))
    return codigo ? ticketsDeEquipo(codigo) : []
  })
}
