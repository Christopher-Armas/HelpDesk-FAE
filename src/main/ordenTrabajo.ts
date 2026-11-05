import type { EventoHistorial, TicketConsulta } from '../shared/tipos'

// Orden de trabajo con el formato de la hoja en Word de TIC DIRACE (OrdenTrabajo.docx, 2026-11-03):
// alas de la FAE y textos al centro con el N.º de ticket, "Datos de usuario" y "Datos del técnico"
// con las fechas, "Descripción problema" junto a "Firma usuario", "Observaciones", "Detalles del
// equipo" junto a "Tipo de equipo" y las tres firmas. De fondo, claro, el escudo de Comunicaciones.
// Lo que la base no guarda (serie, RAM, disco, tipo de equipo y el correo, que se quitó en la
// migración 030) queda en blanco para llenar a mano, igual que las firmas. Solo arma el HTML (no toca la base): una hoja A4 por ticket.

export interface Orden {
  ticket: TicketConsulta
  eventos: EventoHistorial[]
}

const dos = (x: number): string => String(x).padStart(2, '0')
const fechaHora = (d: Date): string =>
  `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}`

export const escapar = (texto: string): string =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Una línea "Etiqueta: dato" de la hoja, sin raya como en el Word (el dato ya viene escapado)
const dato = (etiqueta: string, valor: string): string =>
  `<div class="dato"><span class="etiqueta">${etiqueta}:</span><span class="raya">${valor}</span></div>`

function hoja({ ticket: t, eventos }: Orden): string {
  const creado = new Date(t.creadoEn)
  // Inicio: cuando el técnico lo tomó por primera vez; fin: cuando se cerró
  const inicio = eventos.find((e) => e.estado === 'EN PROCESO')?.fecha
  const fin = eventos.find(
    (e) => e.estado === 'SOLUCIONADO' || e.estado === 'ANULADO' || e.estado === 'NO SOLUCIONADO'
  )?.fecha
  const conFecha = (iso: string | undefined): string => (iso ? fechaHora(new Date(iso)) : '')
  // La hoja no tiene "trabajo realizado": la falla, la solución y los motivos van en observaciones
  const observaciones = [
    t.fallaEncontrada && `Falla encontrada: ${t.fallaEncontrada}`,
    t.solucion && `Solución: ${t.solucion}`,
    t.motivoAnulacion && `Dado de baja: ${t.motivoAnulacion}`,
    t.estado === 'EN ESPERA' && t.motivoEspera && `En espera: ${t.motivoEspera}`,
    t.motivoDevolucion && `Equipo devuelto: ${t.motivoDevolucion}`
  ]
    .filter(Boolean)
    .join('\n')
  const e = (texto: string | null | undefined): string => escapar(texto ?? '')
  const directoria = [t.directoria, t.seccion].filter(Boolean).join(' / ')
  // La base guarda marca y modelo juntos ("DELL OPTIPLEX 7090"): la primera palabra es la marca
  const [marca = '', ...modelo] = (t.equipoModelo ?? '').trim().split(/\s+/)

  return `<section class="hoja">
    <div class="encabezado">
      <div class="logo"></div>
      <p>FUERZA AÉREA ECUATORIANA</p>
      <p>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</p>
      <p class="chico">DEPARTAMENTO DE TIC - DIRECCIÓN DIRACE</p>
      <p>TICKET N.º <span class="numero">${String(t.id).padStart(3, '0')} / ${creado.getFullYear()}</span></p>
    </div>

    <div class="caja personas">
      <div class="usuario">
        <div class="rotulo">DATOS DE USUARIO</div>
        ${dato('Nombre', e(t.solicitante))}
        ${dato('Cédula', e(t.cedula))}
        ${dato('Directoria', e(directoria))}
        ${dato('Teléfono', e(t.telefono))}
        ${dato('Correo', '')}
      </div>
      <div class="tecnico">
        <div class="caja">
          <div class="rotulo">DATOS DEL TÉCNICO</div>
          ${dato('Nombre', e(t.tecnico))}
          ${dato('Cédula', e(t.tecnicoCedula))}
          ${dato('Correo', '')}
        </div>
        <div class="caja fechas">
          ${dato('Fecha de inicio', conFecha(inicio))}
          ${dato('Fecha de fin', conFecha(fin))}
        </div>
      </div>
    </div>

    <div class="fila">
      <div class="caja"><div class="rotulo">DESCRIPCION PROBLEMA</div>
        <div class="texto">${e(t.descripcion)}</div></div>
      <div class="caja"><div class="rotulo">FIRMA USUARIO</div></div>
    </div>
    <div class="caja observaciones"><div class="rotulo">OBSERVACIONES</div>
      <div class="texto">${e(observaciones)}</div></div>

    <div class="fila equipo">
      <div class="caja">
        <div class="rotulo">DETALLES DEL EQUIPO</div>
        ${dato('Marca', e(marca))}
        ${dato('Modelo', e(modelo.join(' ')))}
        ${dato('Serie', '')}
        ${dato('RAM', '')}
        ${dato('Disco', '')}
      </div>
      <div class="caja">
        <div class="rotulo">TIPO DE EQUIPO</div>
        ${dato('Tipo de equipo', '')}
        ${dato('Código', e(t.equipoCodigo))}
      </div>
    </div>

    <div class="fila firmas">
      <div class="caja"><div class="rotulo">FIRMA TÉCNICO</div><div class="nombre">${e(t.tecnico)}</div></div>
      <div class="caja"><div class="rotulo">FIRMA SUPERVISOR</div></div>
      <div class="caja"><div class="rotulo">FIRMA JEFE DE DEPARTAMENTO</div></div>
    </div>
  </section>`
}

// Todas las órdenes en un solo documento, una por hoja. logo y marcaAgua son direcciones data: de la
// imagen (o vacío si no está). Cada imagen va una sola vez en el estilo, aunque haya muchas órdenes.
export function htmlOrdenes(ordenes: Orden[], logo: string, marcaAgua: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: Arial, sans-serif; font-size: 12px; color: #000; margin: 0; }
    .hoja { break-after: page; position: relative; isolation: isolate; }
    .hoja::before { content: ""; position: absolute; top: 275px; left: 50%; width: 380px;
      height: 450px; transform: translateX(-50%); z-index: -1;
      background: center / contain no-repeat; opacity: .1; pointer-events: none; }
    .hoja:last-child { break-after: auto; }
    ${marcaAgua ? `.hoja::before { background-image: url("${marcaAgua}"); }` : ''}
    .encabezado { text-align: center; margin-bottom: 20px; }
    .encabezado p { margin: 2px 0; font-weight: bold; font-size: 12px; }
    .encabezado p.chico { font-size: 10.5px; }
    .logo { width: 240px; height: 94px; margin: 0 auto 14px; background: center / contain no-repeat; }
    ${logo ? `.logo { background-image: url("${logo}"); }` : ''}
    .numero { display: inline-block; min-width: 150px; border-bottom: 1px solid #000;
      font-weight: normal; }
    .caja { border: 1px solid #000; padding: 8px 10px; box-sizing: border-box; }
    .rotulo { font-weight: bold; margin-bottom: 4px; }
    .dato { display: flex; line-height: 21px; }
    .dato .etiqueta { white-space: nowrap; margin-right: 6px; }
    .dato .raya { flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .personas { display: flex; gap: 24px; padding: 18px 18px 14px 22px; margin-bottom: 18px; }
    .usuario { flex: 1; }
    .tecnico { width: 44%; display: flex; flex-direction: column; gap: 10px; }
    .fechas { padding-top: 24px; }
    .fila { display: flex; }
    .fila > .caja { flex: 1; }
    /* Todos los cuadros con sus 4 bordes y montados 1 px sobre el de al lado: así la línea que
       comparten es una sola. Con un borde quitado (border-left: none) Chromium dibuja ese cuadro
       con rellenos en vez de un contorno y en el PDF sus líneas se ven más oscuras (2026-11-05). */
    .fila > .caja + .caja { margin-left: -1px; }
    .fila > .caja { min-height: 110px; }
    .observaciones { min-height: 105px; margin-top: -1px; margin-bottom: 30px; }
    .texto { white-space: pre-wrap; font-size: 11px; }
    .equipo { margin-bottom: 26px; }
    .equipo > .caja { min-height: 0; }
    .firmas > .caja { min-height: 110px; display: flex; flex-direction: column; }
    .firmas .nombre { margin-top: auto; font-size: 10px; text-align: center; }
  </style></head><body>
    ${ordenes.map(hoja).join('')}
  </body></html>`
}
