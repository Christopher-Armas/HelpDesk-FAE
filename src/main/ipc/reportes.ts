import { BrowserWindow, shell } from 'electron'
import { historialDeVarios } from '../datos/atencion'
import { ticketsEntreFechas, ticketsPorNumeros } from '../datos/consulta'
import { informePdf, ordenesPdf, reporteExcel, reportePdf } from '../reportes'
import { logosOrden } from '../logos'
import { exigirAdministrador } from '../sesion'
import {
  MAX_ORDENES,
  type DatosInforme,
  type DatosReporte,
  type LogosOrden,
  type TicketConsulta
} from '../../shared/tipos'
import { manejar } from '../ipcSeguro'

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

// El informe llega como textos: se revisa que tenga la forma esperada y un tamaño razonable
const texto = (valor: unknown): string => String(valor ?? '').slice(0, 200)
function informeValido(datos: DatosInforme): DatosInforme {
  if (!datos || !Array.isArray(datos.cifras) || !Array.isArray(datos.tablas)) {
    throw new Error('No hay datos para el informe.')
  }
  return {
    titulo: texto(datos.titulo),
    periodo: texto(datos.periodo),
    cifras: datos.cifras
      .slice(0, 20)
      .map((c) => ({ titulo: texto(c?.titulo), valor: texto(c?.valor), ayuda: texto(c?.ayuda) })),
    tablas: datos.tablas.slice(0, 10).map((t) => ({
      titulo: texto(t?.titulo),
      columnas: (Array.isArray(t?.columnas) ? t.columnas : []).slice(0, 10).map(texto),
      filas: (Array.isArray(t?.filas) ? t.filas : [])
        .slice(0, 500)
        .map((f) => (Array.isArray(f) ? f : []).slice(0, 10).map(texto))
    }))
  }
}

export function registrarIpcReportes(): void {
  // Reportes personalizados: solo el administrador (sección "Consulta de incidencias", migración 017).
  // Imprimir órdenes, los logos y abrir el archivo siguen libres: los usa también Consulta.
  manejar('reportes:tickets', (_e, desde: unknown, hasta: unknown): Promise<TicketConsulta[]> => {
    exigirAdministrador()
    return ticketsEntreFechas(fechaValida(desde, 'desde'), fechaValida(hasta, 'hasta'))
  })
  manejar('reportes:excel', (e, datos: DatosReporte) => {
    exigirAdministrador()
    return reporteExcel(BrowserWindow.fromWebContents(e.sender), datosValidos(datos))
  })
  manejar('reportes:pdf', (e, datos: DatosReporte) => {
    exigirAdministrador()
    return reportePdf(BrowserWindow.fromWebContents(e.sender), datosValidos(datos))
  })
  // Informe del mes o del trimestre: solo el administrador, como los demás reportes
  manejar('reportes:informe', (e, datos: DatosInforme) => {
    exigirAdministrador()
    return informePdf(BrowserWindow.fromWebContents(e.sender), informeValido(datos))
  })
  // Órdenes de trabajo de uno o varios tickets (los de un mes, un año o los elegidos), en un solo
  // PDF con el formato de la hoja impresa. null si se canceló.
  manejar('reportes:ordenes', async (e, ids: unknown): Promise<string | null> => {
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
  manejar('orden:logos', (): Promise<LogosOrden> => logosOrden())
  // Abre el archivo recién guardado con su programa de Windows (Excel o el lector de PDF).
  // Solo abre un .xlsx o .pdf, que es lo que guarda Reportes.
  manejar('reportes:abrir', (_e, ruta: unknown): Promise<string> => {
    const texto = String(ruta ?? '')
    if (!/\.(xlsx|pdf)$/i.test(texto)) throw new Error('Solo se abren reportes en Excel o PDF.')
    return shell.openPath(texto)
  })
}
