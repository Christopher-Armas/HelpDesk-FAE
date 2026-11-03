import type { EventoHistorial, TicketConsulta } from '../shared/tipos'

// Orden de trabajo con el formato de la hoja impresa de TIC DIRACE (la que se llena a mano):
// encabezado con el escudo del Ecuador y el sello de la FAE, "Identificación usuario solicitante",
// "Mantenimiento TIC DIRACE" y "Validación del trabajo terminado". Las firmas quedan en blanco.
// Solo arma el HTML (no toca la base): una hoja A4 por ticket.

export interface Orden {
  ticket: TicketConsulta
  eventos: EventoHistorial[]
}

const dos = (x: number): string => String(x).padStart(2, '0')
const fechaHora = (d: Date): string =>
  `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}`

export const escapar = (texto: string): string =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function hoja({ ticket: t, eventos }: Orden): string {
  const creado = new Date(t.creadoEn)
  const soloFecha = `${dos(creado.getDate())}/${dos(creado.getMonth() + 1)}/${creado.getFullYear()}`
  const hora = `${dos(creado.getHours())}:${dos(creado.getMinutes())}`
  // Inicio: cuando el técnico lo tomó por primera vez; culminación: cuando se cerró
  const inicio = eventos.find((e) => e.estado === 'EN PROCESO')?.fecha
  const culminacion = eventos.find(
    (e) => e.estado === 'SOLUCIONADO' || e.estado === 'ANULADO' || e.estado === 'NO SOLUCIONADO'
  )?.fecha
  const conFecha = (iso: string | undefined): string => (iso ? fechaHora(new Date(iso)) : '')
  // Observaciones: lo que explica por qué el ticket no se solucionó, si lo hay
  const observaciones = [
    t.motivoAnulacion && `Dado de baja: ${t.motivoAnulacion}`,
    t.estado === 'EN ESPERA' && t.motivoEspera && `En espera: ${t.motivoEspera}`,
    t.motivoDevolucion && `Equipo devuelto: ${t.motivoDevolucion}`
  ]
    .filter(Boolean)
    .join('\n')
  const e = (texto: string | null | undefined): string => escapar(texto ?? '')

  return `<section class="hoja">
    <div class="encabezado">
      <div class="logo-institucional"></div>
      <p>FUERZA AÉREA ECUATORIANA</p>
      <p>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</p>
      <p>DEPARTAMENTO TIC - SOPORTE DIRACE</p>
      <p>HOJA DE TRABAJO - TICKET N.º ${String(t.id).padStart(3, '0')} / ${creado.getFullYear()}</p>
      <p class="estado">ESTADO: ${e(t.estado)}</p>
    </div>

    <table>
      <colgroup><col style="width:18%"><col style="width:17%"><col style="width:9%">
        <col style="width:16%"><col style="width:40%"></colgroup>
      <tr><td colspan="5" class="titulo">IDENTIFICACIÓN USUARIO SOLICITANTE</td></tr>
      <tr><td class="etiqueta">DIRECCIÓN/DPTO./FONO</td>
        <td colspan="4">${e(t.reparto)} / ${e(t.telefono)} - C.I. ${e(t.cedula)}</td></tr>
      <tr><td class="etiqueta">USUARIO:</td><td colspan="4">${e(t.solicitante)}</td></tr>
      <tr><td class="etiqueta">FECHA:</td><td>${soloFecha}</td>
        <td class="etiqueta">HORA:</td><td>${hora}</td>
        <td class="titulo">FIRMA USUARIO</td></tr>
      <tr><td colspan="4"><div class="titulo">REQUERIMIENTO / REPORTE DE FALLA:</div>
          <div class="lineas">${e(t.descripcion)}</div></td>
        <td class="cuadro-firma"><div class="firma"></div><div class="pie">NOMBRE Y FIRMA</div></td></tr>
    </table>

    <table>
      <tr><td colspan="2" class="titulo">DETALLES DEL EQUIPO</td></tr>
      <tr><td><b>CÓDIGO:</b> ${e(t.equipoCodigo) || 'No registrado'}</td><td><b>MARCA / MODELO:</b> ${e(t.equipoModelo) || 'No registrado'}</td></tr>
      <tr><td><b>ENTREGADO POR:</b> ${e(t.equipoEntregadoPor) || 'No registrado'}</td><td><b>RETIRADO POR:</b> ${e(t.equipoRetiradoPor) || 'No registrado'}</td></tr>
    </table>

    <table>
      <colgroup><col style="width:30%"><col style="width:70%"></colgroup>
      <tr><td colspan="2" class="titulo">MANTENIMIENTO TIC DIRACE</td></tr>
      <tr><td class="etiqueta">TÉCNICO DESIGNADO:</td><td>${e(t.tecnico)}</td></tr>
      <tr><td class="etiqueta">FECHA DE INICIO:</td><td>${conFecha(inicio)}</td></tr>
      <tr><td class="etiqueta">FECHA DE CULMINACIÓN:</td><td>${conFecha(culminacion)}</td></tr>
      <tr><td colspan="2">
        <div class="titulo">TRABAJO REALIZADO</div>
        <div class="lineas">${e(t.solucion)}</div>
        <div class="etiqueta" style="margin-top:8px">OBSERVACIONES / RECOMENDACIONES:</div>
        <div class="lineas">${e(observaciones)}</div>
      </td></tr>
    </table>

    <table>
      <colgroup><col style="width:33%"><col style="width:34%"><col style="width:33%"></colgroup>
      <tr><td colspan="3" class="titulo">VALIDACIÓN DEL TRABAJO TERMINADO</td></tr>
      <tr><td class="titulo">TÉCNICO</td><td class="titulo">SUPERVISOR</td>
        <td class="titulo">JEFE DPTO. TIC</td></tr>
      <tr><td class="firma"></td><td class="firma"></td><td class="firma"></td></tr>
      <tr><td class="nombre">${e(t.tecnico)}</td><td class="nombre"></td><td class="nombre"></td></tr>
      <tr><td class="pie">NOMBRE Y FIRMA</td><td class="pie">NOMBRE Y FIRMA</td>
        <td class="pie">NOMBRE Y FIRMA</td></tr>
    </table>
  </section>`
}

// Todas las órdenes en un solo documento, una por hoja. escudo y sello son direcciones data: de la
// imagen (o vacío si no está). Cada imagen va una sola vez en el estilo, aunque haya muchas órdenes.
export function htmlOrdenes(ordenes: Orden[], escudo: string, sello: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: Arial, sans-serif; font-size: 11px; color: #000; margin: 0; }
    .hoja { break-after: page; position: relative; isolation: isolate; }
    .hoja::before { content: ""; position: absolute; inset: 100px 0 50px; background: center / contain no-repeat; opacity: .07; z-index: -1; pointer-events: none; }
    .hoja:last-child { break-after: auto; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    td { border: 1px solid #000; padding: 3px 5px; vertical-align: top; }
    .titulo { text-align: center; font-weight: bold; }
    .etiqueta { font-weight: bold; white-space: nowrap; }
    .encabezado { text-align: center; margin-bottom: 12px; }
    .encabezado p { margin: 3px 0; font-weight: bold; font-size: 11px; }
    .encabezado .estado { font-size: 9px; font-weight: normal; }
    .logo-institucional { width: 165px; height: 64px; margin: 0 auto 5px; background: center / contain no-repeat; }
    ${escudo ? `.logo-institucional { background-image: url("${escudo}"); }` : ''}
    ${sello ? `.hoja::before { background-image: url("${sello}"); }` : ''}
    .lineas { white-space: pre-wrap; line-height: 22px; min-height: 66px;
      background-image: repeating-linear-gradient(transparent 0 21px, #999 21px 22px); }
    .firma { height: 80px; }
    .cuadro-firma { padding: 0; }
    .cuadro-firma .pie { border-top: 1px solid #000; padding: 3px; }
    .pie { text-align: center; font-weight: bold; }
    td.pie { border-top: none; }
    .nombre { text-align: center; font-size: 10px; height: 14px; border-bottom: none; }
  </style></head><body>
    ${ordenes.map(hoja).join('')}
  </body></html>`
}
