import { BrowserWindow, app, dialog, shell } from 'electron'
import { mkdir, readFile, stat, writeFile } from 'fs/promises'
import { join } from 'path'
import { hostname } from 'os'
import {
  adjuntarHoja,
  archivoHoja,
  correoDe,
  infoHoja,
  marcarAvisoEnviado,
  notificacionesDe
} from '../datos/hojas'
import { hojasPorFirmar, ticketPorNumero } from '../datos/consulta'
import { historialDeVarios } from '../datos/atencion'
import { hojaPdfEn } from '../reportes'
import { nombreHoja } from '../../shared/nombres'
import { correoHojaSolucionada } from '../../shared/avisoCorreo'
import {
  ESTADOS,
  type CorreoPreparado,
  type HojaFirmada,
  type Notificacion,
  type TicketConsulta
} from '../../shared/tipos'
import { contarFirmas } from '../../shared/firmas'
import { manejar } from '../ipcSeguro'
import { exigirSesion, obtenerSesion } from '../sesion'

// Hoja de trabajo firmada y avisos por correo (migraciones 027 y 028, 2026-11-02)
const MAXIMO = 5 * 1024 * 1024

function ticketValido(id: unknown): number {
  const n = Number(id)
  if (!Number.isInteger(n) || n <= 0) throw new Error('Falta el ticket.')
  return n
}

// Formato real del archivo por sus primeros bytes, no por la extensión
function formatoDe(datos: Buffer): 'pdf' | 'jpg' | 'png' | null {
  if (datos.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf'
  if (datos[0] === 0xff && datos[1] === 0xd8 && datos[2] === 0xff) return 'jpg'
  if (datos.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return 'png'
  return null
}

// El ticket tiene que estar cerrado: solucionado, o archivado con el equipo ya devuelto
async function ticketCerrado(id: number): Promise<TicketConsulta> {
  const ticket = await ticketPorNumero(id)
  if (!ticket) throw new Error('No existe el ticket.')
  const cerrado =
    ticket.estadoId === ESTADOS.SOLUCIONADO ||
    ticket.estadoId === ESTADOS.NO_SOLUCIONADO ||
    (ticket.estadoId === ESTADOS.ARCHIVADO && !!ticket.equipoDevueltoEn)
  if (!cerrado) throw new Error('El ticket todavía no está cerrado.')
  return ticket
}

// Correo listo para "Preparar correo": destinatario, asunto, texto y la hoja guardada en PDF
async function prepararCorreo(id: number): Promise<CorreoPreparado> {
  const ticket = await ticketCerrado(id)
  const para = await correoDe(ticket.cedula)
  if (!para) {
    throw new Error(
      'La persona no tiene correo registrado. Escríbalo en Altas o use la firma a mano al retirar el equipo.'
    )
  }
  const archivo = `${nombreHoja(ticket.id, ticket.creadoEn, ticket.solicitante)}.pdf`
  const carpeta = join(app.getPath('documents'), 'HelpDesk', 'Hojas por enviar')
  await mkdir(carpeta, { recursive: true })
  const ruta = join(carpeta, archivo)
  const historiales = await historialDeVarios([ticket.id])
  await hojaPdfEn(ruta, { ticket, eventos: historiales.get(ticket.id) ?? [] })
  const { asunto, cuerpo } = correoHojaSolucionada({
    numero: String(ticket.id).padStart(3, '0'),
    solicitante: ticket.solicitante,
    descripcion: ticket.descripcion,
    solucion: ticket.solucion,
    archivo
  })
  return { para, asunto, cuerpo, ruta }
}

export function registrarIpcHojas(): void {
  manejar('hojas:info', (_e, id: unknown): Promise<HojaFirmada | null> =>
    infoHoja(ticketValido(id))
  )
  manejar('hojas:porFirmar', (): Promise<TicketConsulta[]> => hojasPorFirmar())
  manejar('notificaciones:ticket', (_e, id: unknown): Promise<Notificacion[]> =>
    notificacionesDe(ticketValido(id))
  )

  // Elige la hoja firmada en la PC y la guarda en el ticket. El archivo lo elige y lo lee el
  // proceso principal: la pantalla solo manda el número y el tipo. Devuelve null si se canceló.
  // - ELECTRONICA: un PDF firmado con FirmaEC (con al menos una firma).
  // - MANUSCRITA: la hoja firmada a mano y escaneada, en PDF, JPG o PNG (028).
  manejar('hojas:adjuntar', async (e, id: unknown, tipo: unknown): Promise<HojaFirmada | null> => {
    exigirSesion()
    const ticket = ticketValido(id)
    const aMano = tipo === 'MANUSCRITA'
    const datosTicket = await ticketCerrado(ticket)
    const ventana = BrowserWindow.fromWebContents(e.sender)
    const opciones = {
      title: aMano
        ? `Hoja firmada a mano (escaneada) del ticket N.º ${String(ticket).padStart(3, '0')}`
        : `Hoja firmada con FirmaEC del ticket N.º ${String(ticket).padStart(3, '0')}`,
      filters: aMano
        ? [{ name: 'Hoja escaneada (PDF, JPG o PNG)', extensions: ['pdf', 'jpg', 'jpeg', 'png'] }]
        : [{ name: 'PDF firmado', extensions: ['pdf'] }],
      properties: ['openFile' as const]
    }
    const elegido = ventana
      ? await dialog.showOpenDialog(ventana, opciones)
      : await dialog.showOpenDialog(opciones)
    if (elegido.canceled || elegido.filePaths.length === 0) return null
    const ruta = elegido.filePaths[0]
    if ((await stat(ruta)).size > MAXIMO) throw new Error('El archivo pesa más de 5 MB.')
    const datos = await readFile(ruta)
    const formato = formatoDe(datos)
    if (!formato || (!aMano && formato !== 'pdf')) {
      throw new Error(aMano ? 'El archivo no es un PDF, JPG ni PNG.' : 'El archivo no es un PDF.')
    }
    const firmas = formato === 'pdf' ? contarFirmas(datos) : 0
    if (!aMano && firmas === 0) {
      throw new Error(
        'El PDF no tiene firma electrónica. Pida al usuario que lo firme con FirmaEC, o adjúntela como firmada a mano.'
      )
    }
    // Se guarda con un nombre que no se confunde, sea cual sea el del archivo que llegó
    const nombre = `${nombreHoja(ticket, datosTicket.creadoEn, datosTicket.solicitante, true)}${aMano ? ' A MANO' : ''}.${formato}`
    const sesion = obtenerSesion()
    await adjuntarHoja(
      ticket,
      nombre,
      datos,
      firmas,
      sesion?.nombre ?? 'SIN NOMBRE',
      hostname(),
      aMano ? 'MANUSCRITA' : 'ELECTRONICA',
      formato
    )
    return infoHoja(ticket)
  })

  // Abre la hoja firmada con el programa de Windows (copia en la carpeta temporal)
  manejar('hojas:abrir', async (_e, id: unknown): Promise<string> => {
    const ticket = ticketValido(id)
    const hoja = await archivoHoja(ticket)
    if (!hoja) throw new Error('El ticket no tiene hoja firmada.')
    const ruta = join(app.getPath('temp'), hoja.nombre)
    await writeFile(ruta, hoja.datos)
    return shell.openPath(ruta)
  })

  // "Preparar correo" (028): sin cuenta de correo para la app, el técnico envía la hoja desde su
  // propio correo institucional. Se guarda la hoja en Documentos\HelpDesk\Hojas por enviar y se
  // muestra esa carpeta; la pantalla muestra el destinatario, el asunto y el texto para copiar.
  manejar('hojas:preparar', async (_e, id: unknown): Promise<CorreoPreparado> => {
    exigirSesion()
    const correo = await prepararCorreo(ticketValido(id))
    shell.showItemInFolder(correo.ruta)
    return correo
  })

  // Abre el programa de correo de la PC con todo escrito (el PDF se adjunta a mano). La dirección
  // mailto: la arma el proceso principal, no la pantalla.
  manejar('hojas:abrirCorreo', async (_e, id: unknown): Promise<void> => {
    exigirSesion()
    const ticket = await ticketCerrado(ticketValido(id))
    const para = await correoDe(ticket.cedula)
    if (!para) throw new Error('La persona no tiene correo registrado.')
    const archivo = `${nombreHoja(ticket.id, ticket.creadoEn, ticket.solicitante)}.pdf`
    const { asunto, cuerpo } = correoHojaSolucionada({
      numero: String(ticket.id).padStart(3, '0'),
      solicitante: ticket.solicitante,
      descripcion: ticket.descripcion,
      solucion: ticket.solucion,
      archivo
    })
    await shell.openExternal(
      `mailto:${encodeURIComponent(para)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`
    )
  })

  // El técnico confirma que ya envió el correo: el aviso de "solucionado" queda ENVIADO con su nombre
  manejar('hojas:enviado', async (_e, id: unknown): Promise<void> => {
    exigirSesion()
    const ticket = await ticketCerrado(ticketValido(id))
    const para = await correoDe(ticket.cedula)
    if (!para) throw new Error('La persona no tiene correo registrado.')
    await marcarAvisoEnviado(ticket.id, para, obtenerSesion()?.nombre ?? 'SIN NOMBRE')
  })
}
