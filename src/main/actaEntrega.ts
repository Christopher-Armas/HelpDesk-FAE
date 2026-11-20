import type { Equipo, MovimientoEquipo } from '../shared/tipos'
import { escapar } from './ordenTrabajo'

// Acta de entrega-recepcion de un equipo (panel de equipos, paso 4, 2026-11-16). Cuando cambia el
// custodio de un bien se firma un acta (Reglamento de bienes de la Contraloria, Acuerdo
// 067-CG-2018). Se arma con un movimiento del panel: quien entrega, quien recibe, el equipo y el
// motivo. Mismo encabezado y marca de agua que la orden de trabajo. Solo arma el HTML.

const TIC = 'DEPARTAMENTO DE TIC'

const dos = (x: number): string => String(x).padStart(2, '0')
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre'
]
const fechaLarga = (d: Date): string =>
  `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}, a las ${dos(d.getHours())}:${dos(d.getMinutes())}`

// Quien entrega y quien recibe en cada movimiento. En el ingreso no entrega nadie de afuera: lo
// registra TIC. En reparacion y baja el equipo pasa por las manos de TIC.
export function partesDelActa(m: MovimientoEquipo): {
  titulo: string
  entrega: { nombre: string; cedula: string | null }
  recibe: { nombre: string; cedula: string | null }
  texto: string
} {
  const de = { nombre: m.deCustodio ?? TIC, cedula: m.deCedula }
  const a = { nombre: m.aCustodio ?? TIC, cedula: m.aCedula }
  switch (m.tipo) {
    case 'INGRESO':
      return {
        titulo: 'ACTA DE ENTREGA-RECEPCIÓN',
        entrega: { nombre: TIC, cedula: null },
        recibe: a,
        texto: 'se registra en el inventario y se entrega el siguiente equipo'
      }
    case 'CAMBIO DE CUSTODIO':
      return {
        titulo: 'ACTA DE ENTREGA-RECEPCIÓN',
        entrega: de,
        recibe: a,
        texto: 'se realiza el cambio de custodio del siguiente equipo'
      }
    case 'A BODEGA':
      return {
        titulo: 'ACTA DE ENTREGA-RECEPCIÓN',
        entrega: de,
        recibe: a,
        texto: 'se devuelve a la bodega el siguiente equipo'
      }
    case 'A REPARACIÓN':
      return {
        titulo: 'ACTA DE ENTREGA PARA REPARACIÓN',
        entrega: de,
        recibe: { nombre: TIC, cedula: null },
        texto: 'se entrega para su reparación el siguiente equipo, que sigue a cargo de su custodio'
      }
    case 'REPARADO':
      return {
        titulo: 'ACTA DE DEVOLUCIÓN DE EQUIPO REPARADO',
        entrega: { nombre: TIC, cedula: null },
        recibe: a,
        texto: 'se devuelve reparado el siguiente equipo'
      }
    case 'BAJA':
      return {
        titulo: 'ACTA DE ENTREGA-RECEPCIÓN PARA BAJA',
        entrega: de,
        recibe: { nombre: TIC, cedula: null },
        texto: 'se entrega para su baja el siguiente equipo'
      }
  }
}

export function htmlActa(
  m: MovimientoEquipo,
  equipo: Equipo,
  logo: string,
  marcaAgua: string
): string {
  const e = (t: string | null | undefined): string => escapar(t ?? '')
  const p = partesDelActa(m)
  const fila = (etiqueta: string, valor: string | null | undefined): string =>
    `<tr><th>${etiqueta}</th><td>${e(valor) || '&nbsp;'}</td></tr>`
  const firma = (rotulo: string, x: { nombre: string; cedula: string | null }): string =>
    `<div class="firma"><div class="linea"></div><div class="rotulo">${rotulo}</div>
      <div>${e(x.nombre)}</div>${x.cedula ? `<div>C.I. ${e(x.cedula)}</div>` : ''}</div>`

  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: Arial, sans-serif; font-size: 12px; color: #000; margin: 0; }
    .hoja { position: relative; isolation: isolate; }
    .hoja::before { content: ""; position: absolute; top: 275px; left: 50%; width: 380px;
      height: 450px; transform: translateX(-50%); z-index: -1;
      background: center / contain no-repeat; opacity: .1; }
    ${marcaAgua ? `.hoja::before { background-image: url("${marcaAgua}"); }` : ''}
    .encabezado { text-align: center; margin-bottom: 18px; }
    .encabezado p { margin: 2px 0; font-weight: bold; }
    .encabezado p.chico { font-size: 10.5px; }
    .logo { width: 240px; height: 94px; margin: 0 auto 14px; background: center / contain no-repeat; }
    ${logo ? `.logo { background-image: url("${logo}"); }` : ''}
    h1 { font-size: 15px; text-align: center; margin: 14px 0 4px; }
    .numero { text-align: center; margin-bottom: 18px; }
    .parrafo { text-align: justify; line-height: 1.6; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    th, td { border: 1px solid #000; padding: 5px 8px; text-align: left; vertical-align: top; }
    th { width: 34%; background: #f2f2f2; font-weight: bold; }
    .firmas { display: flex; gap: 30px; margin-top: 70px; }
    .firma { flex: 1; text-align: center; font-size: 11px; }
    .firma .linea { border-top: 1px solid #000; margin-bottom: 6px; }
    .firma .rotulo { font-weight: bold; }
    .pie { margin-top: 30px; font-size: 9px; color: #444; }
  </style></head><body><section class="hoja">
    <div class="encabezado">
      <div class="logo"></div>
      <p>FUERZA AÉREA ECUATORIANA</p>
      <p>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</p>
      <p class="chico">DEPARTAMENTO DE TIC - DIRECCIÓN DIRACE</p>
    </div>
    <h1>${p.titulo}</h1>
    <div class="numero">N.º ${m.id}</div>
    <div class="parrafo">
      El ${fechaLarga(new Date(m.fecha))}, ${p.texto}, que entrega
      <b>${e(p.entrega.nombre)}</b>${p.entrega.cedula ? ` (C.I. ${e(p.entrega.cedula)})` : ''} y recibe
      <b>${e(p.recibe.nombre)}</b>${p.recibe.cedula ? ` (C.I. ${e(p.recibe.cedula)})` : ''}, en el
      estado en que se encuentra.
    </div>
    <table>
      ${fila('Código TIC', equipo.codigoTic)}
      ${fila('Código del bien', equipo.codigo)}
      ${fila('Serie', equipo.serial)}
      ${fila('Tipo', equipo.tipo)}
      ${fila('Marca y modelo', [equipo.marca, equipo.modelo].filter(Boolean).join(' '))}
      ${fila('Nombre del dispositivo', equipo.nombre)}
      ${fila('Procesador, RAM y disco', [equipo.procesador, equipo.memoria, equipo.almacenamiento].filter(Boolean).join(', '))}
      ${fila('Reparto', equipo.reparto)}
      ${fila('Directoría y sección', [equipo.directoria, equipo.seccion].filter(Boolean).join(' / '))}
      ${fila('Motivo', m.motivo)}
    </table>
    <div class="firmas">
      ${firma('ENTREGA', p.entrega)}
      ${firma('RECIBE', p.recibe)}
      ${firma('TÉCNICO DE TIC', { nombre: m.usuario, cedula: null })}
    </div>
    <div class="pie">Movimiento N.º ${m.id} del HelpDesk TI, registrado por ${e(m.usuario)}${m.pc ? ` en la PC ${e(m.pc)}` : ''}.</div>
  </section></body></html>`
}
