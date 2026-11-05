import type { EventoHistorial, TicketConsulta } from '../shared/tipos'

// Orden de trabajo con el formato de la hoja de TIC DIRACE (plantillas/OrdenTrabajo.docx):
// encabezado con el logo de la FAE, datos de usuario, del técnico, fechas, descripción, observaciones,
// detalles y tipo del equipo, y las tres firmas. Lo que la base no guarda (cédula y correo del
// técnico, marca, serie, RAM, disco y tipo de equipo) queda en blanco para llenarlo a mano.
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
  // Inicio: cuando el técnico lo tomó por primera vez; fin: cuando se cerró
  const inicio = eventos.find((e) => e.estado === 'EN PROCESO')?.fecha
  const fin = eventos.find(
    (e) => e.estado === 'SOLUCIONADO' || e.estado === 'ANULADO' || e.estado === 'NO SOLUCIONADO'
  )?.fecha
  const conFecha = (iso: string | undefined): string => (iso ? fechaHora(new Date(iso)) : '')
  // Observaciones: lo que hizo el técnico y lo que explica por qué no se solucionó, si lo hay
  const observaciones = [
    t.fallaEncontrada && `Falla encontrada: ${t.fallaEncontrada}`,
    t.solucion && `Solución aplicada: ${t.solucion}`,
    t.motivoAnulacion && `Dado de baja: ${t.motivoAnulacion}`,
    t.estado === 'EN ESPERA' && t.motivoEspera && `En espera: ${t.motivoEspera}`,
    t.motivoDevolucion && `Equipo devuelto: ${t.motivoDevolucion}`
  ]
    .filter(Boolean)
    .join('\n')
  const e = (texto: string | null | undefined): string => escapar(texto ?? '')
  // Una línea "Etiqueta: valor". Lo que la base no guarda queda en blanco para llenarlo a mano
  const linea = (etiqueta: string, valor?: string | null): string =>
    `<div class="linea"><span>${etiqueta}:</span> ${e(valor)}</div>`

  return `<section class="hoja">
    <div class="encabezado">
      <div class="logo-institucional"></div>
      <p>FUERZA AÉREA ECUATORIANA</p>
      <p>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</p>
      <p>DEPARTAMENTO DE TIC - DIRECCIÓN DIRACE</p>
      <p>TICKET N.º ${String(t.id).padStart(3, '0')} / ${creado.getFullYear()}</p>
      <p class="estado">ESTADO: ${e(t.estado)}</p>
    </div>

    <table>
      <colgroup><col style="width:52%"><col style="width:48%"></colgroup>
      <tr><td rowspan="2"><div class="titulo">DATOS DE USUARIO</div>
          ${linea('Nombre', t.solicitante)}${linea('Cédula', t.cedula)}
          ${linea('Directoría', t.directoria ?? t.reparto)}${linea('Teléfono', t.telefono)}
          ${linea('Correo', t.correo)}</td>
        <td><div class="titulo">DATOS DEL TÉCNICO</div>
          ${linea('Nombre', t.tecnico)}${linea('Cédula')}${linea('Correo')}</td></tr>
      <tr><td><div class="titulo">FECHAS</div>
          ${linea('Fecha de inicio', conFecha(inicio))}${linea('Fecha de fin', conFecha(fin))}</td></tr>
    </table>

    <table>
      <colgroup><col style="width:52%"><col style="width:48%"></colgroup>
      <tr><td><div class="titulo">DESCRIPCIÓN DEL PROBLEMA</div>
          <div class="texto">${e(t.descripcion)}</div></td>
        <td><div class="titulo">FIRMA USUARIO</div><div class="firma"></div></td></tr>
      <tr><td colspan="2"><div class="titulo">OBSERVACIONES</div>
          <div class="texto">${e(observaciones)}</div></td></tr>
    </table>

    <table>
      <colgroup><col style="width:52%"><col style="width:48%"></colgroup>
      <tr><td><div class="titulo">DETALLES DEL EQUIPO</div>
          ${linea('Marca')}${linea('Modelo', t.equipoModelo)}${linea('Serie')}
          ${linea('RAM')}${linea('Disco')}</td>
        <td><div class="titulo">TIPO DE EQUIPO</div>
          ${linea('Tipo de equipo')}${linea('Código', t.equipoCodigo)}</td></tr>
    </table>

    <table>
      <colgroup><col style="width:33%"><col style="width:34%"><col style="width:33%"></colgroup>
      <tr><td><div class="titulo">FIRMA TÉCNICO</div><div class="firma"></div>
          <div class="nombre">${e(t.tecnico)}</div></td>
        <td><div class="titulo">FIRMA SUPERVISOR</div><div class="firma"></div></td>
        <td><div class="titulo">FIRMA JEFE DE DEPARTAMENTO</div><div class="firma"></div></td></tr>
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
    td { padding: 4px 8px; }
    .titulo { font-weight: bold; margin-bottom: 4px; }
    .linea { border-bottom: 1px solid #000; min-height: 16px; padding-top: 3px; }
    .linea span { white-space: nowrap; }
    .texto { white-space: pre-wrap; min-height: 70px; }
    .encabezado { text-align: center; margin-bottom: 12px; }
    .encabezado p { margin: 3px 0; font-weight: bold; font-size: 11px; }
    .encabezado .estado { font-size: 9px; font-weight: normal; }
    .logo-institucional { width: 165px; height: 64px; margin: 0 auto 5px; background: center / contain no-repeat; }
    ${escudo ? `.logo-institucional { background-image: url("${escudo}"); }` : ''}
    ${sello ? `.hoja::before { background-image: url("${sello}"); }` : ''}
    .firma { height: 60px; }
    .nombre { text-align: center; font-size: 10px; }
  </style></head><body>
    ${ordenes.map(hoja).join('')}
  </body></html>`
}
