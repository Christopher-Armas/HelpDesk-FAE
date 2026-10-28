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
    (e) => e.estado === 'SOLUCIONADO' || e.estado === 'ANULADO'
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
    <table class="encabezado"><tr>
      <td class="logo"><div class="escudo"></div></td>
      <td class="textos">
        <p>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</p>
        <p>DEPARTAMENTO TIC - SOPORTE DIRACE</p>
        <p>ORDEN DE TRABAJO Nº <u>&nbsp;${String(t.id).padStart(3, '0')}&nbsp;</u> &nbsp;&nbsp; AÑO ${creado.getFullYear()}</p>
      </td>
      <td class="logo"><div class="sello"></div></td>
    </tr></table>

    <table>
      <colgroup><col style="width:18%"><col style="width:17%"><col style="width:9%">
        <col style="width:16%"><col style="width:40%"></colgroup>
      <tr><td colspan="5" class="titulo">IDENTIFICACIÓN USUARIO SOLICITANTE</td></tr>
      <tr><td class="etiqueta">DIRECCIÓN/DPTO./FONO</td>
        <td colspan="4">${e(t.reparto)} / ${e(t.telefono)}</td></tr>
      <tr><td class="etiqueta">USUARIO:</td><td colspan="4">${e(t.solicitante)}</td></tr>
      <tr><td class="etiqueta">FECHA:</td><td>${soloFecha}</td>
        <td class="etiqueta">HORA:</td><td>${hora}</td>
        <td class="titulo">FIRMA USUARIO</td></tr>
      <tr><td colspan="4"><div class="titulo">REQUERIMIENTO / REPORTE DE FALLA:</div>
          <div class="lineas">${e(t.descripcion)}</div></td>
        <td class="cuadro-firma"><div class="firma"></div><div class="pie">NOMBRE Y FIRMA</div></td></tr>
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
    .hoja { break-after: page; }
    .hoja:last-child { break-after: auto; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    td { border: 1px solid #000; padding: 3px 5px; vertical-align: top; }
    .titulo { text-align: center; font-weight: bold; }
    .etiqueta { font-weight: bold; white-space: nowrap; }
    .encabezado { border: 2px solid #000; }
    .encabezado td { border: none; text-align: center; vertical-align: middle; padding: 6px; }
    .encabezado td.logo { width: 17%; }
    .escudo, .sello { width: 78px; height: 78px; margin: 0 auto;
      background: center / contain no-repeat; }
    ${escudo ? `.escudo { background-image: url("${escudo}"); }` : ''}
    ${sello ? `.sello { background-image: url("${sello}"); }` : ''}
    .encabezado p { margin: 4px 0; font-weight: bold; font-size: 12px; }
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
