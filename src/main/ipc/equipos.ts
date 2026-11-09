import { BrowserWindow, dialog } from 'electron'
import { hostname } from 'os'
import { revisarCedula } from '../../shared/cedula'
import { normalizarCodigo } from '../../shared/inventario'
import {
  MAX_ERRORES_ESCALAFON,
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
  cruzarResponsables,
  descartarInventario,
  equipoPorCodigo,
  equiposDePersona,
  equiposSinResponsable,
  historialEquipo,
  prepararInventario
} from '../datos/equipos'
import { ticketsDeEquipo } from '../datos/consulta'
import { leerArchivoInventario } from '../inventarioExcel'
import { EXTENSIONES_TABLA } from '../tablaExcel'
import { pool } from '../db'
import { manejar } from '../ipcSeguro'
import { exigirAdministrador, exigirSesion, obtenerSesion } from '../sesion'

// Control de equipos (migración 033): solo para el administrador, menos lo que usa Altas
function entero(valor: unknown, que: string): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Falta ${que}.`)
  return n
}

function codigo(valor: unknown): string {
  const c = normalizarCodigo(String(valor ?? ''))
  if (!c) throw new Error('Falta el código del equipo.')
  return c
}

export function registrarIpcEquipos(): void {
  // Elegir el archivo del inventario, leerlo, buscar los responsables y dejarlo listo para
  // revisar. null si se cancela.
  manejar(
    'equipos:elegir',
    async (e, repartoId: unknown): Promise<CargaInventarioPreparada | null> => {
      exigirAdministrador()
      const reparto = entero(repartoId, 'el reparto')
      const { rows: r } = await pool.query<{ nombre: string }>(
        'SELECT nombre FROM repartos WHERE id = $1',
        [reparto]
      )
      if (!r[0]) throw new Error('Elija el reparto de los equipos.')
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

      let lectura
      try {
        lectura = await leerArchivoInventario(eleccion.filePaths[0])
      } catch (err) {
        throw new Error(`No se pudo leer el archivo: ${err instanceof Error ? err.message : err}`)
      }
      if (lectura.filas.length === 0) throw new Error('El archivo no tiene ningún equipo válido.')
      const conResponsable = await cruzarResponsables(lectura.filas)
      const { vistaPrevia, cambios } = await prepararInventario(
        lectura.archivo,
        reparto,
        conResponsable,
        lectura.errores.length,
        obtenerSesion()?.usuario ?? 'administrador',
        hostname()
      )
      return {
        archivo: lectura.archivo,
        reparto: r[0].nombre,
        vistaPrevia,
        cambios,
        errores: lectura.errores.slice(0, MAX_ERRORES_ESCALAFON),
        totalErrores: lectura.errores.length
      }
    }
  )

  manejar('equipos:aplicar', (_e, carga: unknown): Promise<VistaPreviaInventario> => {
    exigirAdministrador()
    return aplicarInventario(entero(carga, 'la carga'))
  })
  manejar('equipos:descartar', (_e, carga: unknown): Promise<void> => {
    exigirAdministrador()
    return descartarInventario(entero(carga, 'la carga'))
  })

  manejar('equipos:buscar', (_e, texto: unknown, repartoId: unknown): Promise<Equipo[]> => {
    exigirAdministrador()
    return buscarEquipos(
      String(texto ?? '')
        .trim()
        .slice(0, 100),
      repartoId == null ? null : entero(repartoId, 'el reparto')
    )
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
    return asignarResponsable(codigo(equipo), c, hostname())
  })
  manejar('equipos:historial', (_e, equipo: unknown): Promise<EventoEquipo[]> => {
    exigirAdministrador()
    return historialEquipo(codigo(equipo))
  })
  // Altas (fase 2): la usa también el técnico. Solo lee.
  manejar('equipos:de-persona', (_e, cedula: unknown): Promise<Equipo[]> => {
    exigirSesion()
    const c = String(cedula ?? '').trim()
    if (!revisarCedula(c).valida) return Promise.resolve([])
    return equiposDePersona(c)
  })
  manejar('equipos:por-codigo', (_e, equipo: unknown): Promise<Equipo | null> => {
    exigirSesion()
    const c = normalizarCodigo(String(equipo ?? ''))
    return c ? equipoPorCodigo(c.slice(0, 30)) : Promise.resolve(null)
  })
  manejar('equipos:tickets', (_e, equipo: unknown): Promise<TicketConsulta[]> => {
    exigirAdministrador()
    return ticketsDeEquipo(codigo(equipo))
  })
}
