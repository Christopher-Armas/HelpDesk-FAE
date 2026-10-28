import { BrowserWindow, ipcMain, shell } from 'electron'
import { historialDeVarios } from '../datos/atencion'
import { ticketsEntreFechas, ticketsPorNumeros } from '../datos/consulta'
import { ordenesPdf, reporteExcel, reportePdf } from '../reportes'
import { logosOrden } from '../logos'
import { exigirAdministrador } from '../sesion'
import {
  MAX_ORDENES,
  type DatosReporte,
  type LogosOrden,
  type TicketConsulta
} from '../../shared/tipos'

// Los datos se vuelven a revisar aquí: no se confía solo en la pantalla
function fechaValida(valor: unknown, que: string): Date {
  const d = new Date(String(valor ?? ''))
  if (Number.isNaN(d.getTime())) throw new Error(`Falta la fecha ${que}.`)
  return d
}

function datosValidos(datos: DatosReporte): DatosReporte {
  if (!datos || !Array.isArray(datos.tickets)) throw new Error('No hay tickets para el reporte.')
  return { filtros: String(datos.filtros ?? ''), tickets: datos.tickets }
}

export function registrarIpcReportes(): void {
  // Reportes personalizados: solo el administrador (sección "Consulta de incidencias", migración 017).
  // Imprimir órdenes, los logos y abrir el archivo siguen libres: los usa también Consulta.
  ipcMain.handle(
    'reportes:tickets',
    (_e, desde: unknown, hasta: unknown): Promise<TicketConsulta[]> => {
      exigirAdministrador()
      return ticketsEntreFechas(fechaValida(desde, 'desde'), fechaValida(hasta, 'hasta'))
    }
  )
  ipcMain.handle('reportes:excel', (e, datos: DatosReporte) => {
    exigirAdministrador()
    return reporteExcel(BrowserWindow.fromWebContents(e.sender), datosValidos(datos))
  })
  ipcMain.handle('reportes:pdf', (e, datos: DatosReporte) => {
    exigirAdministrador()
    return reportePdf(BrowserWindow.fromWebContents(e.sender), datosValidos(datos))
  })
  // Órdenes de trabajo de uno o varios tickets (los de un mes, un año o los elegidos), en un solo
  // PDF con el formato de la hoja impresa. null si se canceló.
  ipcMain.handle('reportes:ordenes', async (e, ids: unknown): Promise<string | null> => {
    const numeros = Array.isArray(ids) ? [...new Set(ids.map(Number))] : []
    if (numeros.length === 0 || !numeros.every((x) => Number.isInteger(x) && x > 0)) {
      throw new Error('Elija al menos un ticket.')
    }
    if (numeros.length > MAX_ORDENES) {
      throw new Error(`Son ${numeros.length} órdenes: imprima hasta ${MAX_ORDENES} a la vez.`)
    }
    const tickets = await ticketsPorNumeros(numeros)
    if (tickets.length === 0) throw new Error('No se encontraron esos tickets.')
    const historiales = await historialDeVarios(tickets.map((t) => t.id))
    const ordenes = tickets.map((ticket) => ({
      ticket,
      eventos: historiales.get(ticket.id) ?? []
    }))
    return ordenesPdf(BrowserWindow.fromWebContents(e.sender), ordenes)
  })
  // Logos del encabezado de la orden, para mostrarla en pantalla igual que la hoja impresa
  ipcMain.handle('orden:logos', (): Promise<LogosOrden> => logosOrden())
  // Abre el archivo recién guardado con su programa de Windows (Excel o el lector de PDF).
  // Solo abre un .xlsx o .pdf, que es lo que guarda Reportes.
  ipcMain.handle('reportes:abrir', (_e, ruta: unknown): Promise<string> => {
    const texto = String(ruta ?? '')
    if (!/\.(xlsx|pdf)$/i.test(texto)) throw new Error('Solo se abren reportes en Excel o PDF.')
    return shell.openPath(texto)
  })
}
