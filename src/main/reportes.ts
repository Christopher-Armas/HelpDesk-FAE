import { BrowserWindow, dialog } from 'electron'
import { randomUUID } from 'crypto'
import { rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { basename, join } from 'path'
import ExcelJS from 'exceljs'
import { imagenComoDatos as imagen } from './datos/imagenes'
import { escapar, htmlOrdenes, type Orden } from './ordenTrabajo'
import { logosOrden } from './logos'
import { leerFirmasOrden } from './firmasOrden'
import { htmlActa } from './actaEntrega'
import type {
  DatosInforme,
  DatosReporte,
  Equipo,
  MovimientoEquipo,
  TicketConsulta,
  FirmasOrden
} from '../shared/tipos'
import { nombreDeEquipo, type DirectoriaCatalogo } from '../shared/inventario'
import { generarPlantilla } from './plantillaEquiposExcel'
import { TODAS_LAS_COLUMNAS, columnasElegidas } from '../shared/columnasEquipo'
import { nombreHoja, numeroDelTicket } from '../shared/nombres'
import {
  htmlInformeTecnico,
  nombreInformeTecnico,
  numeroInforme,
  type DatosInformeTecnico
} from '../shared/informeTecnico'
import { emitirInforme, proximoInforme, siglasPropias } from './datos/informes'
import { obtenerSesion } from './sesion'
import { hostname } from 'os'

// Reportes en Excel y PDF con los tickets que se ven en la pantalla Reportes.
// Cada uno pregunta donde guardar; devuelve la ruta, o null si se cancelo.

const dos = (x: number): string => String(x).padStart(2, '0')
const fecha = (d: Date): string =>
  `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}`
const oGuion = (texto: string | null): string => texto || '-'

// Columnas comunes del Excel y del PDF
const COLUMNAS: { titulo: string; ancho: number; valor: (t: TicketConsulta) => string }[] = [
  { titulo: 'N.º', ancho: 10, valor: (t) => numeroDelTicket(t) },
  { titulo: 'Fecha', ancho: 17, valor: (t) => fecha(new Date(t.creadoEn)) },
  { titulo: 'Usuario', ancho: 32, valor: (t) => t.solicitante },
  { titulo: 'Reparto', ancho: 24, valor: (t) => t.reparto },
  { titulo: 'Requerimiento', ancho: 45, valor: (t) => t.descripcion },
  { titulo: 'Categoría', ancho: 15, valor: (t) => oGuion(t.categoria) },
  { titulo: 'Técnico', ancho: 24, valor: (t) => oGuion(t.tecnico) },
  { titulo: 'Estado', ancho: 14, valor: (t) => t.estado }
]

// Columnas de un reporte: si trae tickets anulados, se agrega el motivo (Tickets anulados, 2026-11-02)
function columnasDe(tickets: TicketConsulta[]): typeof COLUMNAS {
  return tickets.some((t) => t.motivoAnulacion)
    ? [
        ...COLUMNAS,
        { titulo: 'Motivo de la anulación', ancho: 40, valor: (t) => oGuion(t.motivoAnulacion) }
      ]
    : COLUMNAS
}

const TITULO = 'Reporte de tickets - HelpDesk TIC DIRACE'

// Firmas al final de los reportes en PDF (formato de oficio): el tecnico y el supervisor lado a lado y
// el jefe de departamento centrado debajo, cada uno con el espacio para firmar, la linea, el nombre y
// el cargo. Desde el 2026-12-09 los nombres salen solos (firmasHtml); si falta alguno, se escribe a
// mano.
const FIRMAS_CSS = `
    .firmas { display: flex; flex-wrap: wrap; justify-content: space-around; row-gap: 24px;
      margin-top: 56px; page-break-inside: avoid; }
    .firma { width: 36%; text-align: center; font-size: 10px; }
    .firma .espacio { height: 48px; border-bottom: 1px solid #000; }
    .firma .nombre { min-height: 14px; margin-top: 4px; }
    .firma .rol { font-weight: bold; }`
// Firma del tecnico solo si el reporte es de un solo tecnico (2026-12-09, pedido de TICs): con su
// nombre y su C.I.; si es de todos los tecnicos, no lleva esa firma. El supervisor y el jefe, siempre,
// con los guardados en Firmas de la orden (059).
async function firmasHtml(tecnico: { nombre: string; ci: string } | null = null): Promise<string> {
  const guardadas = await leerFirmasOrden().catch(() => null)
  const firma = (rol: string, nombre: string, ci: string): string =>
    `<div class="firma"><div class="espacio"></div><div class="nombre">${escapar(nombre.trim())}${
      ci.trim() ? `<br>C.I.: ${escapar(ci.trim())}` : ''
    }</div><div class="rol">${rol}</div></div>`
  return `<div class="firmas">${[
    tecnico ? firma('TÉCNICO', tecnico.nombre, tecnico.ci) : '',
    firma('SUPERVISOR', guardadas?.supervisor ?? '', guardadas?.supervisorCi ?? ''),
    firma('JEFE DE DEPARTAMENTO', guardadas?.jefe ?? '', guardadas?.jefeCi ?? '')
  ].join('')}</div>`
}

// El tecnico del reporte de tickets: el unico que aparece en los tickets impresos; con varios, null
function tecnicoUnico(tickets: TicketConsulta[]): { nombre: string; ci: string } | null {
  const con = tickets.filter((t) => t.tecnico)
  const nombres = new Set(con.map((t) => t.tecnico))
  if (nombres.size !== 1) return null
  return { nombre: con[0].tecnico ?? '', ci: con.find((t) => t.tecnicoCedula)?.tecnicoCedula ?? '' }
}

async function preguntarRuta(
  ventana: BrowserWindow | null,
  extension: string,
  tipo: string,
  // Nombre que se propone; si no, "Reporte HelpDesk AAAA-MM-DD"
  nombre?: string
): Promise<string | null> {
  const hoy = new Date()
  const opciones = {
    title: 'Guardar reporte',
    // Con la hora (2026-11-09): con solo la fecha, el segundo reporte del dia tenia el mismo nombre
    // que el primero, que casi siempre sigue abierto en Excel, y no se podia guardar
    defaultPath: `${nombre ?? `Reporte HelpDesk ${hoy.getFullYear()}-${dos(hoy.getMonth() + 1)}-${dos(hoy.getDate())} ${dos(hoy.getHours())}h${dos(hoy.getMinutes())}`}.${extension}`,
    filters: [{ name: tipo, extensions: [extension] }]
  }
  const { canceled, filePath } = ventana
    ? await dialog.showSaveDialog(ventana, opciones)
    : await dialog.showSaveDialog(opciones)
  return canceled || !filePath ? null : filePath
}

// Guarda el archivo. Si Windows no deja escribirlo, casi siempre es porque el mismo archivo esta
// abierto en Excel o en el lector de PDF: se explica en palabras simples (antes salia
// "EBUSY: resource busy or locked").
async function guardarArchivo(ruta: string, escribir: () => Promise<unknown>): Promise<void> {
  try {
    await escribir()
  } catch (err) {
    const codigo = (err as NodeJS.ErrnoException).code
    if (codigo === 'EBUSY' || codigo === 'EPERM' || codigo === 'EACCES') {
      throw new Error(
        `el archivo "${basename(ruta)}" está abierto en otro programa (Excel o el lector de PDF). Ciérrelo, o guarde el reporte con otro nombre.`
      )
    }
    throw err
  }
}

// Cuantos tickets hay de cada estado, en el orden en que aparecen
function porEstado(tickets: TicketConsulta[]): [string, number][] {
  const cuenta = new Map<string, number>()
  for (const t of tickets) cuenta.set(t.estado, (cuenta.get(t.estado) ?? 0) + 1)
  return [...cuenta.entries()]
}

export async function reporteExcel(
  ventana: BrowserWindow | null,
  datos: DatosReporte
): Promise<string | null> {
  const ruta = await preguntarRuta(ventana, 'xlsx', 'Excel')
  if (!ruta) return null

  const libro = new ExcelJS.Workbook()
  const hoja = libro.addWorksheet('Tickets')
  hoja.addRow([TITULO]).font = { bold: true, size: 14 }
  hoja.addRow([datos.filtros])
  hoja.addRow([`Total: ${datos.tickets.length} tickets. Generado el ${fecha(new Date())}`])
  hoja.addRow([])
  const columnas = columnasDe(datos.tickets)
  const encabezado = hoja.addRow(columnas.map((c) => c.titulo))
  encabezado.font = { bold: true }
  encabezado.eachCell((celda) => {
    celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } }
    celda.border = { bottom: { style: 'thin' } }
  })
  for (const t of datos.tickets) hoja.addRow(columnas.map((c) => c.valor(t)))
  columnas.forEach((c, i) => {
    hoja.getColumn(i + 1).width = c.ancho
  })
  // La fila de titulos queda fija al bajar
  hoja.views = [{ state: 'frozen', ySplit: 5 }]

  const resumen = libro.addWorksheet('Resumen')
  resumen.addRow(['Estado', 'Tickets']).font = { bold: true }
  for (const fila of porEstado(datos.tickets)) resumen.addRow(fila)
  resumen.addRow(['Total', datos.tickets.length]).font = { bold: true }
  resumen.getColumn(1).width = 18
  resumen.getColumn(2).width = 10

  await guardarArchivo(ruta, () => libro.xlsx.writeFile(ruta))
  return ruta
}

async function htmlReporte(datos: DatosReporte): Promise<string> {
  // Sello de la FAE desde la base; si no esta, el reporte sale sin sello
  const sello = await imagen('sello_fae')
  const resumen = porEstado(datos.tickets)
    .map(([estado, total]) => `<span>${escapar(estado)}: <b>${total}</b></span>`)
    .join('')
  const columnas = columnasDe(datos.tickets)
  const filas = datos.tickets
    .map((t) => `<tr>${columnas.map((c) => `<td>${escapar(c.valor(t))}</td>`).join('')}</tr>`)
    .join('')
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: Arial, sans-serif; font-size: 10px; color: #000; margin: 0; }
    header { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
    header img { height: 56px; }
    h1 { font-size: 15px; margin: 0 0 4px; }
    p { margin: 2px 0; }
    .resumen { margin: 8px 0; display: flex; flex-wrap: wrap; gap: 16px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #999; padding: 3px 4px; text-align: left; vertical-align: top; }
    th { background: #d9e2f3; }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; }${FIRMAS_CSS}
  </style></head><body>
    <header>${sello ? `<img src="${sello}" alt="">` : ''}<div>
      <h1>${TITULO}</h1>
      <p>${escapar(datos.filtros)}</p>
      <p>Generado el ${fecha(new Date())}</p>
    </div></header>
    <div class="resumen"><span>Total: <b>${datos.tickets.length}</b></span>${resumen}</div>
    <table><thead><tr>${columnas.map((c) => `<th>${c.titulo}</th>`).join('')}</tr></thead>
    <tbody>${filas || `<tr><td colspan="${columnas.length}">Sin tickets.</td></tr>`}</tbody></table>
    ${await firmasHtml(tecnicoUnico(datos.tickets))}
  </body></html>`
}

export async function reportePdf(
  ventana: BrowserWindow | null,
  datos: DatosReporte
): Promise<string | null> {
  const ruta = await preguntarRuta(ventana, 'pdf', 'PDF')
  if (!ruta) return null
  await guardarPdf(ruta, await htmlReporte(datos), {
    landscape: true,
    margins: { top: 0.4, bottom: 0.5, left: 0.4, right: 0.4 },
    displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate:
      '<div style="font-size:8px;width:100%;text-align:center">Página <span class="pageNumber"></span> de <span class="totalPages"></span></div>'
  })
  return ruta
}

// Informe del mes o del trimestre (2026-11-03): las cifras arriba y las tablas debajo, en A4
// vertical, con el sello de la FAE. Los textos vienen de la pantalla, ya revisados en el IPC.
export async function informePdf(
  ventana: BrowserWindow | null,
  datos: DatosInforme
): Promise<string | null> {
  // El nombre del archivo, sin los caracteres que Windows no acepta
  const nombre = `${datos.titulo} ${datos.periodo}`.replace(/[\\/:*?"<>|]/g, '')
  const ruta = await preguntarRuta(ventana, 'pdf', 'PDF', nombre)
  if (!ruta) return null
  const sello = await imagen('sello_fae')
  const celda = (etiqueta: string, v: string, i: number): string =>
    `<${etiqueta}${i > 0 ? ' class="num"' : ''}>${escapar(v)}</${etiqueta}>`
  const cifras = datos.cifras
    .map(
      (c) =>
        `<div class="cifra"><span>${escapar(c.titulo)}</span><b>${escapar(c.valor)}</b>${c.ayuda ? `<small>${escapar(c.ayuda)}</small>` : ''}</div>`
    )
    .join('')
  const tablas = datos.tablas
    .map((t) => {
      const cabecera = t.columnas.map((c, i) => celda('th', c, i)).join('')
      const filas =
        t.filas.map((f) => `<tr>${f.map((v, i) => celda('td', v, i)).join('')}</tr>`).join('') ||
        `<tr><td colspan="${t.columnas.length}">Sin tickets.</td></tr>`
      return `<h2>${escapar(t.titulo)}</h2><table><thead><tr>${cabecera}</tr></thead><tbody>${filas}</tbody></table>`
    })
    .join('')
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: Arial, sans-serif; font-size: 11px; color: #000; margin: 0; }
    header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    header img { height: 60px; }
    h1 { font-size: 17px; margin: 0 0 4px; }
    h2 { font-size: 13px; margin: 16px 0 6px; }
    p { margin: 2px 0; }
    .cifras { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .cifra { border: 1px solid #999; border-radius: 6px; padding: 6px 8px; }
    .cifra span { display: block; font-size: 10px; color: #333; }
    .cifra b { font-size: 16px; white-space: pre-line; }
    .cifra small { display: block; font-size: 8.5px; color: #555; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #999; padding: 4px 6px; text-align: left; }
    th { background: #d9e2f3; }
    .num { text-align: right; white-space: nowrap; }
    tr { page-break-inside: avoid; }${FIRMAS_CSS}
  </style></head><body>
    <header>${sello ? `<img src="${sello}" alt="">` : ''}<div>
      <h1>${escapar(datos.titulo)} - HelpDesk TIC DIRACE</h1>
      <p>Tickets registrados en ${escapar(datos.periodo)}.</p>
      <p>Generado el ${fecha(new Date())}</p>
    </div></header>
    <div class="cifras">${cifras}</div>
    ${tablas}
    ${await firmasHtml()}
  </body></html>`
  await guardarPdf(ruta, html, {
    margins: { top: 0.5, bottom: 0.6, left: 0.5, right: 0.5 },
    displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate:
      '<div style="font-size:8px;width:100%;text-align:center">Página <span class="pageNumber"></span> de <span class="totalPages"></span></div>'
  })
  return ruta
}

// Informe tecnico de equipos con el diseno del modelo de TICs: el logo de los
// informes tecnicos arriba y "1 de 2" abajo, como el modelo. null si se cancelo.
export async function informeTecnicoPdf(
  ventana: BrowserWindow | null,
  datos: DatosInformeTecnico
): Promise<string | null> {
  // El numero (046): se propone el nombre con el proximo numero y se aparta recien cuando ya se
  // eligio donde guardar, asi un informe cancelado no gasta numero. Si otra PC guardo antes, el
  // informe lleva el siguiente (el archivo puede quedar con el nombre propuesto).
  // Las siglas son las escritas en la hoja y el numero sigue la secuencia de esas siglas (084)
  const anio = Number(datos.fecha.slice(0, 4))
  const propuesto = numeroInforme(datos.codigo, anio, await proximoInforme(datos.codigo, anio))
  const ruta = await preguntarRuta(
    ventana,
    'pdf',
    'PDF',
    nombreInformeTecnico({ ...datos, numero: propuesto })
  )
  if (!ruta) return null
  // Comprobar el logo antes de apartar el numero del informe.
  const logo = await imagen('logo_informe_tecnico')
  const sesion = obtenerSesion()
  // El reparto de quien lo hace se anota, y si no tiene siglas guardadas quedan estas
  const { repartoId } = await siglasPropias(sesion)
  const n = await emitirInforme(datos.codigo, repartoId, hostname(), anio, datos.asunto, {
    para: [datos.paraNombre, datos.paraCargo].filter((t) => t.trim()).join(', '),
    firma: [datos.firmaGrado, datos.firmaNombre].filter((t) => t.trim()).join(' '),
    equipos: datos.equipos.map((e) => `${e.codigo} (${e.equipo})`).join(', '),
    usuario: sesion ? (sesion.usuario ?? sesion.nombre) : ''
  })
  datos = { ...datos, numero: numeroInforme(datos.codigo, anio, n) }
  await guardarPdf(ruta, htmlInformeTecnico(datos, logo), {
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate:
      // Numero de pagina en Arial 11, como el documento de Word
      '<div style="font-size:11pt;width:100%;text-align:center;font-family:Arial">' +
      '<span class="pageNumber"></span> de <span class="totalPages"></span></div>',
    // Margenes del documento de Word de TICs: 2,5 cm arriba y abajo, 3 cm a
    // los lados. Electron los pide en pulgadas (1 cm = 0,3937 pulgadas).
    margins: { top: 2.5 / 2.54, bottom: 2.5 / 2.54, left: 3 / 2.54, right: 3 / 2.54 }
  })
  return ruta
}

// Dibuja el HTML en una ventana oculta y lo guarda en PDF (A4). La ventana no ejecuta codigo ni
// carga nada de afuera.
async function guardarPdf(
  ruta: string,
  html: string,
  opciones: Electron.PrintToPDFOptions
): Promise<void> {
  const oculta = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: true, javascript: false }
  })
  // El HTML va en un archivo temporal: una direccion data: no admite mas de 2 MB y con muchas
  // ordenes se pasa (ERR_INVALID_URL). El archivo se borra al terminar.
  const temporal = join(tmpdir(), `helpdesk-reporte-${randomUUID()}.html`)
  try {
    await writeFile(temporal, html, 'utf-8')
    await oculta.loadFile(temporal)
    const pdf = await oculta.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      ...opciones
    })
    await guardarArchivo(ruta, () => writeFile(ruta, pdf))
  } finally {
    oculta.destroy()
    await rm(temporal, { force: true })
  }
}

// Ordenes de trabajo de uno o varios tickets en un solo PDF, una por hoja, con el formato de la
// hoja impresa (ordenTrabajo.ts). Los logos se obtienen de la base.
export async function ordenesPdf(
  ventana: BrowserWindow | null,
  ordenes: Orden[],
  // Las escritas sobre la hoja antes de imprimir (Consulta y Modificacion). Sin ellas (portal de
  // solicitantes) salen las guardadas en Firmas de la orden (059 y 060)
  firmas?: FirmasOrden
): Promise<string | null> {
  const nombre =
    ordenes.length === 1
      ? // Una sola: con numero, ano y solicitante, para no confundirla con otra (2026-11-02)
        nombreHoja(ordenes[0].ticket)
      : `Ordenes de trabajo ${numeroDelTicket(ordenes[0].ticket).replace('/', '-')} a ${numeroDelTicket(
          ordenes[ordenes.length - 1].ticket
        ).replace('/', '-')}`
  const ruta = await preguntarRuta(ventana, 'pdf', 'PDF', nombre)
  if (!ruta) return null
  // Logos PNG de la base compartida, sin depender de archivos locales.
  const { logo, marcaAgua } = await logosOrden()
  // Si no se pueden leer las firmas, la orden sale igual, con la linea para firmar a mano
  const usadas =
    firmas ??
    (await leerFirmasOrden().catch(() => ({
      supervisor: '',
      supervisorCi: '',
      jefe: '',
      jefeCi: ''
    })))
  const html = htmlOrdenes(ordenes, logo, marcaAgua, usadas)
  await guardarPdf(ruta, html, {
    margins: { top: 8 / 25.4, bottom: 8 / 25.4, left: 8 / 25.4, right: 8 / 25.4 }
  })
  return ruta
}

// Acta de entrega-recepcion de un movimiento del panel de equipos (paso 4), en PDF A4 con el mismo
// encabezado que la orden de trabajo. El nombre del archivo lleva el numero y el equipo.
export async function actaPdf(
  ventana: BrowserWindow | null,
  movimiento: MovimientoEquipo,
  equipo: Equipo
): Promise<string | null> {
  const nombre = `Acta ${movimiento.id} ${nombreDeEquipo(equipo)}`.replace(/[\\/:*?"<>|]/g, '-')
  const ruta = await preguntarRuta(ventana, 'pdf', 'PDF', nombre)
  if (!ruta) return null
  const { logo, marcaAgua } = await logosOrden()
  await guardarPdf(ruta, htmlActa(movimiento, equipo, logo, marcaAgua), {
    margins: { top: 0.6, bottom: 0.6, left: 0.8, right: 0.8 }
  })
  return ruta
}

// Plantilla vacia de "Cargar parque informatico" (2026-12-07), para el reparto que no tiene OCS
export async function plantillaParqueExcel(
  ventana: BrowserWindow | null,
  directorias: DirectoriaCatalogo[]
): Promise<string | null> {
  const ruta = await preguntarRuta(ventana, 'xlsx', 'Excel', 'Plantilla parque informático')
  if (!ruta) return null
  await guardarArchivo(ruta, () =>
    generarPlantilla(
      ruta,
      {
        repartos: [],
        directorias: directorias.map((d) => ({
          nombre: d.nombre,
          secciones: d.secciones.map((s) => s.nombre)
        })),
        ubicaciones: []
      },
      true
    )
  )
  return ruta
}

// Informe de equipos en Excel (Panel de equipos, 2026-11-16): los equipos que se ven en el panel
// (todos o los del filtro), con todos sus datos, y una hoja Resumen con cuantos hay por situacion,
// directoria, tipo, sistema operativo y RAM. Reemplaza a "Cargar plantilla": los equipos ya se
// cargaron una vez y desde ahora se ingresan y se corrigen a mano.
export async function equiposExcel(
  ventana: BrowserWindow | null,
  equipos: Equipo[],
  filtro: string,
  claves?: readonly string[]
): Promise<string | null> {
  const hoy = new Date()
  const ruta = await preguntarRuta(
    ventana,
    'xlsx',
    'Excel',
    `Equipos HelpDesk ${hoy.getFullYear()}-${dos(hoy.getMonth() + 1)}-${dos(hoy.getDate())} ${dos(hoy.getHours())}h${dos(hoy.getMinutes())}`
  )
  if (!ruta) return null

  // Las columnas elegidas en el Reporte de equipos (2026-11-17); sin elegir, todas
  const columnas = columnasElegidas(claves ?? TODAS_LAS_COLUMNAS)

  const libro = new ExcelJS.Workbook()
  const hoja = libro.addWorksheet('Equipos')
  const n = columnas.length
  // Titulo, que lleva y el total, cada uno en una sola celda y sin ajustar: el texto se extiende
  // hacia la derecha como en cualquier Excel. (Combinados sobre el ancho de la tabla, con pocas
  // columnas el texto quedaba mas ancho que las celdas y se veia cruzado por la cuadricula.)
  hoja.addRow(['HelpDesk TI - Reporte de equipos']).getCell(1).font = { bold: true, size: 14 }
  hoja.addRow([filtro]).getCell(1).font = { size: 10 }
  hoja.addRow([`Total: ${equipos.length} equipos. Generado el ${fecha(hoy)}`]).getCell(1).font = {
    size: 10
  }
  hoja.addRow([])

  const borde: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFB7C3D6' } },
    left: { style: 'thin', color: { argb: 'FFB7C3D6' } },
    bottom: { style: 'thin', color: { argb: 'FFB7C3D6' } },
    right: { style: 'thin', color: { argb: 'FFB7C3D6' } }
  }
  const encabezado = hoja.addRow(columnas.map((c) => c.titulo))
  encabezado.height = 20
  encabezado.eachCell((celda) => {
    celda.font = { bold: true }
    celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } }
    celda.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    celda.border = borde
  })
  for (const e of equipos) {
    const fila = hoja.addRow(columnas.map((c) => c.valor(e)))
    fila.eachCell({ includeEmpty: true }, (celda) => {
      celda.border = borde
      celda.alignment = { vertical: 'top' }
    })
  }
  // Cada columna del ancho de su texto mas largo (con un tope), para que nada se corte
  columnas.forEach((c, i) => {
    const largo = Math.max(c.titulo.length, ...equipos.map((e) => c.valor(e).length))
    hoja.getColumn(i + 1).width = Math.min(Math.max(largo + 2, 8), 60)
  })
  // Lo que pasa del tope se ajusta en varias lineas en vez de taparse con la celda de al lado
  hoja.eachRow((fila, numero) => {
    if (numero <= 5) return
    fila.eachCell((celda, col) => {
      if (String(celda.value ?? '').length + 2 > 60 && col <= n) {
        celda.alignment = { vertical: 'top', wrapText: true }
      }
    })
  })
  hoja.views = [{ state: 'frozen', ySplit: 5, xSplit: 1 }]
  hoja.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: n } }
  hoja.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }

  // Resumen: cuantos hay de cada cosa, de mayor a menor, con el mismo formato
  const resumen = libro.addWorksheet('Resumen')
  let anchoResumen = 12
  const bloque = (titulo: string, valor: (e: Equipo) => string | null): void => {
    const cuenta = new Map<string, number>()
    for (const e of equipos) {
      const v = valor(e) || '(sin dato)'
      cuenta.set(v, (cuenta.get(v) ?? 0) + 1)
    }
    const cab = resumen.addRow([titulo, 'Equipos'])
    cab.eachCell((celda) => {
      celda.font = { bold: true }
      celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } }
      celda.border = borde
    })
    for (const [v, cantidad] of [...cuenta].sort((a, b) => b[1] - a[1])) {
      resumen.addRow([v, cantidad]).eachCell((celda) => (celda.border = borde))
      anchoResumen = Math.max(anchoResumen, v.length + 2)
    }
    resumen.addRow([])
  }
  // Un bloque por cada columna elegida que se puede contar (RAM, disco, procesador, directoria...);
  // si no hay ninguna, por situacion
  const contables = columnas.filter((c) => c.resumen)
  for (const c of contables.length ? contables : columnasElegidas(['situacion'])) {
    bloque(c.titulo, c.valor)
  }
  resumen.addRow(['Total', equipos.length]).font = { bold: true }
  resumen.getColumn(1).width = Math.min(anchoResumen, 60)
  resumen.getColumn(2).width = 10

  await guardarArchivo(ruta, () => libro.xlsx.writeFile(ruta))
  return ruta
}

// Reporte de equipos en PDF (Control de equipos, Reporte de equipos, 2026-11-16): A4 horizontal con
// el sello, la linea de que lleva, el total por situacion, las columnas principales y las firmas,
// como el reporte de tickets.
export async function equiposPdf(
  ventana: BrowserWindow | null,
  equipos: Equipo[],
  filtro: string,
  claves?: readonly string[]
): Promise<string | null> {
  const hoy = new Date()
  const ruta = await preguntarRuta(
    ventana,
    'pdf',
    'PDF',
    `Equipos HelpDesk ${hoy.getFullYear()}-${dos(hoy.getMonth() + 1)}-${dos(hoy.getDate())} ${dos(hoy.getHours())}h${dos(hoy.getMinutes())}`
  )
  if (!ruta) return null
  const sello = await imagen('sello_fae')
  const e = (t: string | null | undefined): string => escapar(t ?? '')
  // Las columnas elegidas; sin elegir, las principales
  const columnas: [string, (x: Equipo) => string][] = claves
    ? columnasElegidas(claves).map((c) => [c.titulo, c.valor])
    : [
        ['Código TIC', (x) => x.codigoTic],
        ['Código del bien', (x) => x.codigo ?? ''],
        ['Tipo', (x) => x.tipo ?? ''],
        ['Marca y modelo', (x) => [x.marca, x.modelo].filter(Boolean).join(' ')],
        [
          'Procesador, RAM y disco',
          (x) => [x.procesador, x.memoria, x.almacenamiento].filter(Boolean).join(', ')
        ],
        ['IP', (x) => x.ip ?? ''],
        ['Custodio', (x) => x.custodio ?? ''],
        ['Directoría', (x) => [x.directoria, x.seccion].filter(Boolean).join(' / ')],
        ['Situación', (x) => x.situacion]
      ]
  // Con muchas columnas la letra baja un poco para que entren en la hoja horizontal
  const letra = columnas.length > 12 ? 7.5 : columnas.length > 9 ? 8.5 : 9.5
  const cuenta = new Map<string, number>()
  for (const x of equipos) cuenta.set(x.situacion, (cuenta.get(x.situacion) ?? 0) + 1)
  const resumen = [...cuenta].map(([s, n]) => `<span>${escapar(s)}: <b>${n}</b></span>`).join('')
  const filas = equipos
    .map((x) => `<tr>${columnas.map(([, v]) => `<td>${e(v(x))}</td>`).join('')}</tr>`)
    .join('')
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: Arial, sans-serif; font-size: ${letra}px; color: #000; margin: 0; }
    header { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
    header img { height: 56px; }
    h1 { font-size: 15px; margin: 0 0 4px; }
    p { margin: 2px 0; }
    .resumen { margin: 8px 0; display: flex; flex-wrap: wrap; gap: 16px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #999; padding: 3px 4px; text-align: left; vertical-align: top; }
    th { background: #d9e2f3; }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; }${FIRMAS_CSS}
  </style></head><body>
    <header>${sello ? `<img src="${sello}" alt="">` : ''}<div>
      <h1>HelpDesk TI - Reporte de equipos</h1>
      <p>${escapar(filtro)}</p>
      <p>Generado el ${fecha(hoy)}</p>
    </div></header>
    <div class="resumen"><span>Total: <b>${equipos.length}</b></span>${resumen}</div>
    <table><thead><tr>${columnas.map(([t]) => `<th>${t}</th>`).join('')}</tr></thead>
    <tbody>${filas || `<tr><td colspan="${columnas.length}">Sin equipos.</td></tr>`}</tbody></table>
    ${await firmasHtml()}
  </body></html>`
  await guardarPdf(ruta, html, {
    landscape: true,
    margins: { top: 0.4, bottom: 0.5, left: 0.4, right: 0.4 },
    displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate:
      '<div style="font-size:8px;width:100%;text-align:center">Página <span class="pageNumber"></span> de <span class="totalPages"></span></div>'
  })
  return ruta
}
