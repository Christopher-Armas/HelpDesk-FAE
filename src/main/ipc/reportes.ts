import { BrowserWindow, shell } from 'electron'
import { historialDeVarios } from '../datos/atencion'
import { ticketsEntreFechas, ticketsPorNumeros } from '../datos/consulta'
import { equipoPorCodigo } from '../datos/equipos'
import { informePdf, informeTecnicoPdf, ordenesPdf, reporteExcel, reportePdf } from '../reportes'
import { numeroInforme, type DatosInformeTecnico } from '../../shared/informeTecnico'
import {
  guardarSiglasInforme,
  informesEmitidos,
  listarSiglasInforme,
  proximoInforme,
  siglasPropias
} from '../datos/informes'
import { controlNumeracion } from '../datos/numeracion'
import { logosOrden } from '../logos'
import { leerFirmasOrden } from '../firmasOrden'
import { htmlOrdenes, type Orden } from '../ordenTrabajo'
import { CLAVES_IMAGEN, imagenComoDatos } from '../datos/imagenes'
import { exigirAdministrador, exigirSesion, obtenerSesion } from '../sesion'
import { guardarHoja, hojasGuardadas } from '../datos/hojaOrden'
import {
  MAX_ORDENES,
  type DatosInforme,
  type DatosReporte,
  type LogosOrden,
  type TicketConsulta,
  type ControlNumeracion,
  type SiglasInforme,
  type SiglasPropias,
  FirmasOrden
} from '../../shared/tipos'
import { manejar } from '../ipcSeguro'
import { listarCategorias } from '../datos/tickets'
import { validarCedula } from '../../shared/cedula'

// Los datos se vuelven a revisar aqui: no se confia solo en la pantalla
function fechaValida(valor: unknown, que: string): Date {
  const d = new Date(String(valor ?? ''))
  if (Number.isNaN(d.getTime())) throw new Error(`Falta la fecha ${que}.`)
  return d
}

function datosValidos(datos: DatosReporte): DatosReporte {
  if (!datos || !Array.isArray(datos.tickets)) throw new Error('No hay tickets para el reporte.')
  return { filtros: String(datos.filtros ?? ''), tickets: datos.tickets }
}

// El informe llega como textos: se revisa que tenga la forma esperada y un tamano razonable
const texto = (valor: unknown): string => String(valor ?? '').slice(0, 200)
// El informe tecnico llega como textos: se recortan a un tamano razonable y se exige lo minimo
function informeTecnicoValido(d: DatosInformeTecnico): DatosInformeTecnico {
  const t = (v: unknown, max = 300): string =>
    String(v ?? '')
      .trim()
      .slice(0, max)
  const largo = (v: unknown): string => t(v, 4000)
  if (!d || !Array.isArray(d.equipos) || d.equipos.length === 0) {
    throw new Error('Agregue al menos un equipo a la tabla.')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t(d.fecha))) throw new Error('Falta la fecha del informe.')
  // Las siglas (084): letras y cifras en mayusculas, separadas por guiones, como FA-JI-H
  if (!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(t(d.codigo, 30).toUpperCase())) {
    throw new Error('Escriba las siglas del informe: letras, números y guiones, como FA-JI-H.')
  }
  // Todos los campos son obligatorios
  // El nombre de PARA es opcional (2026-12-09): sin el, sale solo el cargo
  const campos = [
    d.ciudad,
    d.paraCargo,
    d.asunto,
    d.antecedente,
    d.desarrollo,
    d.analisis,
    d.conclusion,
    d.recomendacion,
    d.firmaNombre,
    d.firmaGrado,
    d.firmaCargo
  ]
  const filasVacias = d.equipos.some((e) =>
    [e?.codigo, e?.equipo, e?.marcaModelo, e?.novedad].some((v) => !t(v))
  )
  if (campos.some((v) => !t(v)) || filasVacias) {
    throw new Error('Llene todos los campos del informe y de la tabla.')
  }
  return {
    // Las siglas escritas en la hoja (084); el numero lo pone la base al guardar
    codigo: t(d.codigo, 30).toUpperCase(),
    numero: '',
    fecha: t(d.fecha, 10),
    ciudad: t(d.ciudad, 60),
    paraNombre: t(d.paraNombre),
    paraCargo: t(d.paraCargo),
    asunto: t(d.asunto),
    antecedente: largo(d.antecedente),
    desarrollo: largo(d.desarrollo),
    equipos: d.equipos.slice(0, 100).map((e) => ({
      codigo: t(e?.codigo, 60),
      equipo: t(e?.equipo, 80),
      marcaModelo: t(e?.marcaModelo, 120),
      novedad: t(e?.novedad, 600)
    })),
    analisis: largo(d.analisis),
    conclusion: largo(d.conclusion),
    recomendacion: largo(d.recomendacion),
    firmaNombre: t(d.firmaNombre),
    firmaGrado: t(d.firmaGrado),
    firmaCargo: t(d.firmaCargo)
  }
}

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

// Las ordenes de trabajo de esos tickets, con su historial y la ficha de su equipo. La usan la
// vista de la hoja en Consulta y el PDF.
async function cargarOrdenes(ids: unknown): Promise<Orden[]> {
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
  // La ficha del equipo de cada ticket, si esta en el inventario (marca, serie, RAM...)
  const equipos = await Promise.all(
    tickets.map((t) => (t.equipoCodigo ? equipoPorCodigo(t.equipoCodigo).catch(() => null) : null))
  )
  const ordenes = tickets.map((ticket, i) => ({
    ticket,
    eventos: historiales.get(ticket.id) ?? [],
    equipo: equipos[i]
  }))
  return ordenes
}

export function registrarIpcReportes(): void {
  manejar('imagen:obtener', (_e, clave: unknown): Promise<string> => {
    const conocida = CLAVES_IMAGEN.find((permitida) => permitida === clave)
    if (!conocida) throw new Error('La imagen solicitada no está disponible.')
    return imagenComoDatos(conocida)
  })
  // Reportes personalizados: solo el administrador (seccion "Consulta de incidencias", migracion 017).
  // Imprimir ordenes, los logos y abrir el archivo siguen libres: los usa tambien Consulta.
  manejar('reportes:tickets', (_e, desde: unknown, hasta: unknown): Promise<TicketConsulta[]> => {
    exigirAdministrador()
    return ticketsEntreFechas(fechaValida(desde, 'desde'), fechaValida(hasta, 'hasta'))
  })
  // Control de numeracion por reparto de un ano (auditorias, 2026-11-30)
  manejar('reportes:control-numeracion', (_e, anio: unknown): Promise<ControlNumeracion> => {
    exigirAdministrador()
    const a = Number(anio)
    if (!Number.isInteger(a) || a < 2000 || a > 2999) throw new Error('Elija el año.')
    return controlNumeracion(a)
  })
  manejar('reportes:excel', (e, datos: DatosReporte) => {
    exigirAdministrador()
    return reporteExcel(BrowserWindow.fromWebContents(e.sender), datosValidos(datos))
  })
  manejar('reportes:pdf', (e, datos: DatosReporte) => {
    exigirAdministrador()
    return reportePdf(BrowserWindow.fromWebContents(e.sender), datosValidos(datos))
  })
  // Informe del mes o del trimestre: solo el administrador, como los demas reportes
  manejar('reportes:informe', (e, datos: DatosInforme) => {
    exigirAdministrador()
    return informePdf(BrowserWindow.fromWebContents(e.sender), informeValido(datos))
  })
  // El informe tecnico lo hacen tecnicos y administradores (084). Las siglas del reparto de quien
  // lo hace, para llenarlas solas en la hoja
  manejar('reportes:siglas-propias', (): Promise<SiglasPropias> => {
    exigirSesion()
    return siglasPropias(obtenerSesion())
  })
  // El numero que tendria el proximo informe con esas siglas, para mostrarlo en la hoja (084)
  manejar(
    'reportes:proximo-informe',
    async (_e, siglas: unknown, anio: unknown): Promise<string> => {
      exigirSesion()
      const a = Number(anio)
      if (!Number.isInteger(a) || a < 2000 || a > 2999) throw new Error('Falta el año del informe.')
      const s = String(siglas ?? '')
        .trim()
        .toUpperCase()
        .slice(0, 30)
      if (!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(s)) throw new Error('Siglas no válidas.')
      return numeroInforme(s, a, await proximoInforme(s, a))
    }
  )
  // Siglas del informe de cada reparto (084): las pone el administrador
  manejar('reportes:siglas-informe', (): Promise<SiglasInforme[]> => {
    exigirAdministrador()
    return listarSiglasInforme()
  })
  manejar(
    'reportes:guardar-siglas-informe',
    (_e, reparto: unknown, siglas: unknown): Promise<string | null> => {
      exigirAdministrador()
      const id = Number(reparto)
      if (!Number.isInteger(id)) throw new Error('Falta el reparto.')
      return guardarSiglasInforme(id, String(siglas ?? '').slice(0, 40))
    }
  )
  // Registro de informes tecnicos emitidos (083)
  manejar('reportes:informes-emitidos', () => {
    exigirAdministrador()
    return informesEmitidos()
  })
  // Informe tecnico de equipos: tecnicos y administradores (084)
  manejar('reportes:informe-tecnico', (e, datos: DatosInformeTecnico) => {
    exigirSesion()
    return informeTecnicoPdf(BrowserWindow.fromWebContents(e.sender), informeTecnicoValido(datos))
  })
  // Ordenes de trabajo de uno o varios tickets (los de un mes, un ano o los elegidos), en un solo
  // PDF con el formato de la hoja impresa. null si se cancelo.
  manejar('reportes:ordenes', async (e, ids: unknown, firmas: unknown): Promise<string | null> => {
    // Las firmas escritas sobre la hoja (2026-11-25), que empiezan con las guardadas en Firmas de la
    // orden. No son obligatorias (2026-11-27): lo que falte sale con la linea para firmar a mano.
    // Lo que se escribe si se revisa: el nombre solo con letras y la cedula valida.
    const f = (firmas ?? {}) as Partial<FirmasOrden>
    const texto = (v: unknown): string => String(v ?? '').trim()
    const nombres: FirmasOrden = {
      supervisor: texto(f.supervisor).toUpperCase(),
      supervisorCi: texto(f.supervisorCi),
      jefe: texto(f.jefe).toUpperCase(),
      jefeCi: texto(f.jefeCi)
    }
    // El nombre solo con letras (con tildes y la Ñ), espacios y puntos del grado (TCRN.)
    const nombreValido = (n: string): boolean =>
      n === '' || (/^[A-ZÁÉÍÓÚÜÑ.]+( [A-ZÁÉÍÓÚÜÑ.]+)*$/.test(n) && n.length <= 150)
    // Cedula ecuatoriana valida (provincia y digito verificador), como en Altas
    const ciValida = (c: string): boolean => c === '' || validarCedula(c)
    if (!nombreValido(nombres.supervisor) || !nombreValido(nombres.jefe)) {
      throw new Error('Los nombres de las firmas van solo con letras.')
    }
    if (!ciValida(nombres.supervisorCi) || !ciValida(nombres.jefeCi)) {
      throw new Error('Corrija la cédula del supervisor o del jefe: no es válida.')
    }
    const ordenes = await cargarOrdenes(ids)
    // Datos del tecnico escritos sobre la hoja, si la base no los tiene (por ticket)
    const escritos = ((f.porTicket ?? {}) as Record<string, unknown>) || {}
    const porTicket: Record<string, string> = {}
    for (const { ticket } of ordenes) {
      if (!ticket.tecnico) {
        const n = texto(escritos[`tecnico-${ticket.id}`]).toUpperCase()
        if (!nombreValido(n))
          throw new Error(`El nombre del técnico de la orden ${ticket.numero} va solo con letras.`)
        if (n) porTicket[`tecnico-${ticket.id}`] = n
      }
      if (!ticket.tecnicoCedula) {
        const c = texto(escritos[`tecnicoCi-${ticket.id}`])
        if (!ciValida(c))
          throw new Error(
            `Corrija la cédula del técnico de la orden ${ticket.numero}: no es válida.`
          )
        if (c) porTicket[`tecnicoCi-${ticket.id}`] = c
      }
    }
    // Lo que la base no tiene y se lleno sobre la hoja solo para imprimir ("x-<campo>-<id>"): de
    // los tickets que se imprimen, como texto corto
    const impresos = new Set(ordenes.map((o) => String(o.ticket.id)))
    // Primero lo guardado de la hoja (079); lo escrito ahora en la pantalla va encima
    Object.assign(porTicket, await hojasGuardadas(ordenes.map((o) => o.ticket.id)))
    for (const [k, v] of Object.entries(escritos)) {
      const m = /^x-[a-zA-Z]+-(\d+)$/.exec(k)
      if (m && impresos.has(m[1])) porTicket[k] = texto(v).slice(0, 500)
    }
    nombres.porTicket = porTicket
    return ordenesPdf(BrowserWindow.fromWebContents(e.sender), ordenes, nombres)
  })
  // La hoja de trabajo para verla en Consulta antes de imprimir, con los nombres del supervisor y
  // del jefe como campos para escribir sobre ella (2026-11-25)
  // editable false: solo para verla (Modificacion)
  // modificar true: con la categoria y el trabajo realizado para corregir (Modificacion)
  manejar(
    'reportes:vista-ordenes',
    async (_e, ids: unknown, editable: unknown, modificar: unknown): Promise<string> => {
      const ordenes = await cargarOrdenes(ids)
      const { logo, marcaAgua } = await logosOrden()
      // Solo para ver (Consulta, 2026-11-27): con las firmas guardadas. Para escribir sobre ella
      // (Modificacion), la pantalla pone las firmas en los campos.
      const verSolo = editable === false
      const firmas = verSolo
        ? await leerFirmasOrden().catch(() => ({
            supervisor: '',
            supervisorCi: '',
            jefe: '',
            jefeCi: ''
          }))
        : { supervisor: '', supervisorCi: '', jefe: '', jefeCi: '' }
      // Solo para ver: tambien con lo guardado de la hoja (079)
      const conHoja = verSolo
        ? { ...firmas, porTicket: await hojasGuardadas(ordenes.map((o) => o.ticket.id)) }
        : firmas
      return htmlOrdenes(
        ordenes,
        logo,
        marcaAgua,
        conHoja,
        !verSolo,
        modificar === true ? { categorias: await listarCategorias() } : undefined
      )
    }
  )
  // Lo escrito sobre la hoja de trabajo (079): leerlo al abrir la orden y guardarlo en Modificacion
  manejar('hoja-orden:leer', (_e, ids: unknown): Promise<Record<string, string>> => {
    exigirSesion()
    const lista = Array.isArray(ids) ? ids.map(Number).filter((n) => Number.isInteger(n)) : []
    return hojasGuardadas(lista.slice(0, 200))
  })
  manejar('hoja-orden:guardar', (_e, id: unknown, porTicket: unknown): Promise<void> => {
    exigirSesion()
    const n = Number(id)
    if (!Number.isInteger(n) || n <= 0) throw new Error('Falta el ticket.')
    const s = obtenerSesion()
    return guardarHoja(n, (porTicket ?? {}) as Record<string, unknown>, s?.nombre ?? '')
  })
  // Logos del encabezado de la orden, para mostrarla en pantalla igual que la hoja impresa
  manejar('orden:logos', (): Promise<LogosOrden> => logosOrden())
  // Abre el archivo recien guardado con su programa de Windows (Excel o el lector de PDF).
  // Solo abre un .xlsx o .pdf, que es lo que guarda Reportes.
  manejar('reportes:abrir', (_e, ruta: unknown): Promise<string> => {
    const texto = String(ruta ?? '')
    if (!/\.(xlsx|pdf)$/i.test(texto)) throw new Error('Solo se abren reportes en Excel o PDF.')
    return shell.openPath(texto)
  })
}
