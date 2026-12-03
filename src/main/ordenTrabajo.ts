import { NIVELES_PRIORIDAD } from '../shared/tipos'
import type { Equipo, EventoHistorial, FirmasOrden, TicketConsulta } from '../shared/tipos'
import { numeroDelTicket } from '../shared/nombres'

// Hoja de trabajo del ticket: "Formulario de registro de soporte tecnico y tickets" (diseno
// con barras azul marino y doradas en las esquinas, cuadro del ticket con
// prioridad y estado, y 6 secciones numeradas). Se llena con lo que la app sabe del ticket y, si
// el equipo esta en el inventario, de su ficha (marca, modelo, serie, RAM, disco, sistema). Lo que
// no se sabe (prioridad, repuestos...) queda con su raya o su casilla para llenar a mano.
// Solo arma el HTML (no toca la base): una hoja A4 por ticket. De fondo, claro, el escudo de
// Comunicaciones.

// Lo que hace falta para corregir la orden sobre la hoja en Modificacion: las categorias vigentes
export interface Edicion {
  categorias: { id: number; nombre: string }[]
}

export interface Orden {
  ticket: TicketConsulta
  eventos: EventoHistorial[]
  // El equipo del ticket en el inventario (por su codigo), si esta
  equipo?: Equipo | null
}

const dos = (x: number): string => String(x).padStart(2, '0')
const fechaHora = (d: Date): string =>
  `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}`
const soloFecha = (d: Date): string =>
  `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()}`

export const escapar = (texto: string): string =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// "Etiqueta: dato" con una raya para escribir a mano si el dato falta (el dato ya viene escapado)
const dato = (etiqueta: string, valor: string, clase = ''): string =>
  `<div class="dato ${clase}"><b>${etiqueta}:</b><span class="${valor ? 'lleno' : 'raya'}">${valor}</span></div>`

// Una casilla con su texto; marcada si corresponde
const casilla = (texto: string, marcada = false): string =>
  `<span class="opcion"><span class="casilla${marcada ? ' marcada' : ''}"></span>${texto}</span>`

function hoja(
  { ticket: t, eventos, equipo }: Orden,
  firmas: FirmasOrden,
  editable: boolean,
  // Modificacion (2026-11-25): la categoria y el trabajo realizado se corrigen sobre la hoja
  edicion?: Edicion
): string {
  const e = (texto: string | null | undefined): string => escapar(texto ?? '')
  // El nombre escrito al imprimir; si no hay (portal de solicitantes), la raya para escribirlo a mano
  // En la vista de Consulta (editable) es un campo para escribir el nombre sobre la hoja
  // Nombre y C.I. de quien firma. En la vista de Consulta (editable) son dos campos para escribir
  // sobre la hoja: el nombre solo con letras en mayuscula y la cedula con 10 cifras (2026-11-25).
  // Sin datos (portal de solicitantes) quedan las rayas para escribirlos a mano.
  const nombreFirma = (nombre: string, ci: string, cual?: 'supervisor' | 'jefe'): string =>
    editable && cual
      ? `<textarea class="campo-firma" data-firma="${cual}" rows="1" maxlength="150" aria-label="Nombre"></textarea>
         <div class="ci-firma">C.I.: <input class="campo-firma campo-ci" data-firma="${cual}Ci" maxlength="10" inputmode="numeric" aria-label="Cédula"></div>`
      : nombre.trim()
        ? `<div class="nombre-firma">${e(nombre)}</div>${ci.trim() ? `<div>C.I.: ${e(ci)}</div>` : ''}`
        : ''
  // Firma del tecnico (2026-11-25): su nombre y su C.I. salen de la base; si faltan, en la vista
  // de Consulta se escriben sobre la hoja (por ticket) y en el PDF salen los escritos
  const escrito = (clave: string): string => firmas.porTicket?.[`${clave}-${t.id}`] ?? ''
  const nombreTec = t.tecnico ?? ''
  const ciTec = t.tecnicoCedula ?? ''
  const firmaTecnico = editable
    ? (nombreTec
        ? `<div class="nombre-firma">${e(nombreTec)}</div>`
        : `<textarea class="campo-firma" data-firma="tecnico-${t.id}" rows="1" maxlength="150" aria-label="Nombre del técnico"></textarea>`) +
      (ciTec
        ? `<div>C.I.: ${e(ciTec)}</div>`
        : `<div class="ci-firma">C.I.: <input class="campo-firma campo-ci" data-firma="tecnicoCi-${t.id}" maxlength="10" inputmode="numeric" aria-label="Cédula del técnico"></div>`)
    : nombreTec || escrito('tecnico')
      ? `<div class="nombre-firma">${e(nombreTec || escrito('tecnico'))}</div>${ciTec || escrito('tecnicoCi') ? `<div>C.I.: ${e(ciTec || escrito('tecnicoCi'))}</div>` : ''}`
      : ''
  // Categoria y trabajo realizado: en Modificacion se corrigen sobre la hoja si el ticket esta
  // abierto o solucionado (como antes en el formulario); si no, solo se leen
  const corrige = Boolean(edicion) && [1, 2, 3, 5].includes(t.estadoId)
  const opcionesCategoria = (edicion?.categorias ?? [])
    .map(
      (c) =>
        `<option value="${c.id}"${c.id === t.categoriaId ? ' selected' : ''}>${e(c.nombre)}</option>`
    )
    .join('')
  // Si la orden tiene una categoria que ya no se usa, se ve pero no se puede volver a elegir
  const categoriaVieja =
    t.categoriaId && !edicion?.categorias.some((c) => c.id === t.categoriaId)
      ? `<option value="${t.categoriaId}" selected disabled>${e(t.categoria)} (ya no se usa)</option>`
      : ''
  const categoriaHtml = corrige
    ? `<div class="dato"><b>Categoría:</b><select class="campo-hoja" data-campo="categoria"><option value=""${t.categoriaId ? '' : ' selected'} disabled>Elija la categoría</option>${categoriaVieja}${opcionesCategoria}</select></div>`
    : dato('Categoría', e(t.categoria))
  // Desde 2026-11-26 la falla y la solucion se escriben en un solo campo (Atencion tecnica): si son
  // iguales, va una sola fila "Diagnostico y Solucion Aplicada"
  const unificado = Boolean(t.fallaEncontrada) && t.fallaEncontrada === t.solucion
  const etiquetaTrabajo = unificado
    ? 'Diagnóstico y Solución Aplicada'
    : 'Acción Realizada / Solución Aplicada'
  const trabajoHtml = corrige
    ? `<div class="dato largo"><b>${etiquetaTrabajo}:</b><textarea class="campo-hoja" data-campo="trabajo" rows="2" maxlength="2000">${e(t.solucion)}</textarea></div>`
    : dato(etiquetaTrabajo, e(t.solucion), 'largo')
  // Espacios que la base no tiene (2026-11-25): en la vista se llenan sobre la hoja y salen en el
  // PDF, pero no se guardan. Van por ticket en porTicket con la clave "x-<campo>-<id>".
  const clave = (campo: string): string => `x-${campo}-${t.id}`
  const xv = (campo: string): string => firmas.porTicket?.[clave(campo)] ?? ''
  // Un dato: el de la base si lo hay; si no, un espacio para escribir (vista) o lo escrito (PDF)
  const llenar = (
    etiqueta: string,
    campo: string,
    base: string | null | undefined,
    clase = ''
  ): string => {
    if (base) return dato(etiqueta, e(base), clase)
    if (!editable) return dato(etiqueta, e(xv(campo)), clase)
    const caja =
      clase === 'largo'
        ? `<textarea class="campo-hoja" data-firma="${clave(campo)}" rows="1" maxlength="500"></textarea>`
        : `<input class="campo-hoja" data-firma="${clave(campo)}" maxlength="150">`
    return `<div class="dato ${clase}"><b>${etiqueta}:</b>${caja}</div>`
  }
  // Casillas: en la vista se marcan con un clic (una sola o varias); en el PDF salen marcadas
  // las que se eligieron. base: las que ya vienen marcadas por la base.
  const casillas = (
    campo: string,
    lista: string[],
    base: string[] = [],
    varias = false
  ): string => {
    if (!editable) {
      const elegidas = xv(campo) ? xv(campo).split('|') : base
      return lista.map((x) => casilla(x, elegidas.includes(x))).join('')
    }
    return lista
      .map(
        (x) =>
          `<label class="opcion"><input type="${varias ? 'checkbox' : 'radio'}" name="${clave(campo)}" data-firma="${clave(campo)}" value="${e(x)}"${base.includes(x) ? ' checked' : ''}>${x}</label>`
      )
      .join('')
  }
  // "Otro:" con su espacio corto
  const otro = (campo: string, base = ''): string =>
    base
      ? `<span class="lleno corta">${e(base)}</span>`
      : editable
        ? `<input class="campo-hoja corta" data-firma="${clave(campo)}" maxlength="60">`
        : `<span class="${xv(campo) ? 'lleno' : 'raya'} corta">${e(xv(campo))}</span>`
  const creado = new Date(t.creadoEn)
  // Inicio: cuando el tecnico lo tomo por primera vez; fin: cuando se cerro
  const inicio = t.atendidoEn ?? eventos.find((x) => x.estado === 'SIENDO ATENDIDO')?.fecha
  const fin = eventos.find(
    (x) => x.estado === 'SOLUCIONADO' || x.estado === 'ANULADO' || x.estado === 'NO SOLUCIONADO'
  )?.fecha
  const conFecha = (iso: string | undefined | null): string => (iso ? fechaHora(new Date(iso)) : '')

  // Estado del cuadro del ticket
  const pendiente = t.estado === 'ESPERANDO ATENCIÓN'
  const enProceso = t.estado === 'SIENDO ATENDIDO' || t.estado === 'EN ESPERA'
  const resuelto = t.estado === 'SOLUCIONADO'
  const cerrado = !pendiente && !enProceso && !resuelto

  // Equipo: de la ficha del inventario si esta; si no, lo que se anoto en Altas
  const tipo = (equipo?.tipo ?? '').toUpperCase()
  const [marcaAltas = '', ...modeloAltas] = (t.equipoModelo ?? '').trim().split(/\s+/)
  const marca = equipo?.marca ?? (equipo ? '' : marcaAltas)
  const modelo = equipo?.modelo ?? (equipo ? '' : modeloAltas.join(' '))
  const codigo = t.equipoCodigo ?? equipo?.codigoTic ?? ''
  const conocidos = ['ESCRITORIO', 'LAPTOP', 'PORTATIL', 'IMPRESORA', 'SERVIDOR']
  const otroTipo = tipo && !conocidos.includes(tipo) ? tipo : ''

  // Detalles adicionales: lo que explica por que el ticket no se soluciono, si lo hay
  const detalles = [
    t.estado === 'EN ESPERA' && t.motivoEspera && `En espera: ${t.motivoEspera}`,
    t.motivoDevolucion && `Equipo devuelto: ${t.motivoDevolucion}`,
    t.motivoAnulacion && `Dado de baja: ${t.motivoAnulacion}`
  ]
    .filter(Boolean)
    .join('. ')
  // Donde esta la persona, en una sola linea como en el Rastreo de equipos (2026-12-02, pedido de
  // Christopher): reparto, directoria, seccion y, si se conoce, la oficina del equipo
  const ubicacion = [t.reparto, t.directoria, t.seccion, equipo?.ubicacion ?? equipo?.area]
    .filter(Boolean)
    .join(' · ')

  return `<section class="hoja">
    <div class="barra arriba izquierda"></div><div class="barra arriba derecha"></div>
    <div class="barra abajo izquierda"></div><div class="barra abajo derecha"></div>

    <div class="encabezado">
      <div class="logo"></div>
      <h1>FUERZA AÉREA ECUATORIANA</h1>
      <p>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL FAE</p>
      <p>DEPARTAMENTO DE TECNOLOGÍAS DE LA INFORMACIÓN Y COMUNICACIÓN (TIC) - DIRECCIÓN DIRACE</p>
      <h2>FORMULARIO DE REGISTRO DE SOPORTE TÉCNICO Y TICKETS</h2>
    </div>

    <div class="ticket">
      <div class="ticket-cabecera">
        <div class="ticket-numero">TICKET N.°: <span>${e(numeroDelTicket(t))}</span></div>
        <div class="ticket-fecha"><b>FECHA DE REPORTE:</b> ${soloFecha(creado)}</div>
      </div>
      <div class="ticket-fila"><b>PRIORIDAD:</b> ${NIVELES_PRIORIDAD.map((n) => casilla(n.nombre, n.nivel === t.prioridad)).join('')}${t.casoPrioritario ? '<span class="caso-prioritario">CASO PRIORITARIO</span>' : ''}</div>
      <div class="ticket-fila"><b>ESTADO:</b> ${casilla('Pendiente', pendiente)}${casilla('En Proceso', enProceso)}${casilla('Resuelto', resuelto)}${casilla('Cerrado', cerrado)}</div>
    </div>

    <div class="dos">
      <div>
        <h3>1. DATOS DEL USUARIO (SOLICITANTE)</h3>
        <div class="cuadro">
          ${dato('Nombre Completo', e(t.solicitante))}
          ${dato('Cédula / ID', e(t.cedula))}
          ${dato('Ubicación', e(ubicacion))}
          ${dato('Teléfono / Ext.', e(t.telefono))}
          ${llenar('Correo Electrónico', 'correo', t.correo)}
        </div>
      </div>
      <div>
        <h3>2. DATOS DEL TÉCNICO ASIGNADO</h3>
        <div class="cuadro">
          ${dato('Nombre del Técnico', e(t.tecnico))}
          ${
            ciTec
              ? dato('Cédula', e(ciTec))
              : editable
                ? `<div class="dato"><b>Cédula:</b><input class="campo-firma campo-ci" data-firma="tecnicoCi-${t.id}" maxlength="10" inputmode="numeric" aria-label="Cédula del técnico"></div>`
                : dato('Cédula', e(escrito('tecnicoCi')))
          }
          ${llenar('Correo / Contacto', 'correoTec', t.tecnicoCorreo)}
          ${dato('Fecha/Hora Inicio', conFecha(inicio))}
          ${dato('Fecha/Hora Fin', conFecha(fin))}
        </div>
      </div>
    </div>

    <h3>3. DETALLES DEL EQUIPO AFECTADO</h3>
    <div class="cuadro">
      <div class="dato una-linea"><b>Tipo de Equipo:</b>
        ${
          tipo
            ? `${casilla('PC Escritorio', tipo === 'ESCRITORIO')}${casilla('Laptop', tipo === 'LAPTOP' || tipo === 'PORTATIL')}${casilla('Impresora', tipo === 'IMPRESORA')}${casilla('Red/Comunicaciones')}${casilla('Servidor', tipo === 'SERVIDOR')}${casilla('Otro:', Boolean(otroTipo))}<span class="${otroTipo ? 'lleno' : 'raya'} corta">${e(otroTipo)}</span>`
            : `${casillas('tipo', ['PC Escritorio', 'Laptop', 'Impresora', 'Red/Comunicaciones', 'Servidor', 'Otro:'])}${otro('tipoOtro')}`
        }
      </div>
      <div class="tres">
        ${llenar('Marca', 'marca', marca)}${llenar('Modelo', 'modelo', modelo)}${llenar('N.° de Serie', 'serie', equipo?.serial)}
      </div>
      <div class="tres">
        ${llenar('Identificación del equipo', 'codigo', codigo)}${llenar('Memoria RAM', 'ram', equipo?.memoria)}${llenar('Disco Duro / Almacenamiento', 'disco', equipo?.almacenamiento)}
      </div>
      ${llenar('Sistema Operativo', 'sistema', equipo?.sistema, 'mitad')}
    </div>

    <h3>4. DESCRIPCIÓN DEL PROBLEMA (REPORTE DEL USUARIO)</h3>
    <div class="cuadro">
      ${dato('Falla Reportada', e(t.descripcion), 'largo')}
      ${llenar('Detalles adicionales', 'detalles', detalles, 'largo')}
      ${editable && !detalles ? '' : '<div class="renglon"></div><div class="renglon"></div>'}
    </div>

    <h3>5. DIAGNÓSTICO, INTERVENCIÓN Y SOLUCIÓN</h3>
    <div class="cuadro">
      ${categoriaHtml}
      ${unificado ? '' : llenar('Hallazgo / Diagnóstico Técnico', 'hallazgo', t.fallaEncontrada, 'largo')}
      ${trabajoHtml}
      <div class="dato una-linea"><b>Repuestos / Componentes Utilizados:</b>
        ${casillas('repuestos', ['Fuente de poder', 'Disco duro', 'Memoria RAM', 'Cableado', 'Otro:'], [], true)}${otro('repuestoOtro')}
      </div>
      <div class="dato"><b>Estado Final del Equipo:</b>
        ${casillas('estadoFinal', ['Operativo al 100%', 'Requiere Taller', 'Baja / No Reparable'], resuelto ? ['Operativo al 100%'] : [])}
      </div>
    </div>

    <div class="seccion-firmas">
    <h3>6. FIRMAS DE RESPONSABILIDAD Y CONFORMIDAD</h3>
    <div class="firmas">
      <div class="firma"><div class="firma-titulo">FIRMA DEL USUARIO</div>
        <div class="firma-espacio"></div>
        <div class="firma-pie"><div>${e(t.solicitante)}</div><div>C.I.: ${e(t.cedula)}</div></div></div>
      <div class="firma"><div class="firma-titulo">FIRMA DEL TÉCNICO</div>
        <div class="firma-espacio"></div>
        <div class="firma-pie">${firmaTecnico}</div></div>
      <div class="firma"><div class="firma-titulo">FIRMA DEL SUPERVISOR</div>
        <div class="firma-espacio"></div>
        <div class="firma-pie">${nombreFirma(firmas.supervisor, firmas.supervisorCi, 'supervisor')}</div></div>
      <div class="firma"><div class="firma-titulo">FIRMA JEFE DE DEPARTAMENTO</div>
        <div class="firma-espacio"></div>
        <div class="firma-pie">${nombreFirma(firmas.jefe, firmas.jefeCi, 'jefe')}</div></div>
    </div>
    </div>
  </section>`
}

// Todas las ordenes en un solo documento, una por hoja. logo y marcaAgua son direcciones data: de la
// imagen (o vacio si no esta). Cada imagen va una sola vez en el estilo, aunque haya muchas ordenes.
// firmas: nombre y C.I. del supervisor y del jefe. Salen de Firmas de la orden (059 y 060) y se
// pueden cambiar sobre la hoja solo para esa impresion. Vacios: queda la linea para firmar a mano.
export function htmlOrdenes(
  ordenes: Orden[],
  logo: string,
  marcaAgua: string,
  firmas: FirmasOrden,
  // true: para verla en Consulta con los nombres de las firmas para escribir
  editable = false,
  edicion?: Edicion
): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: Arial, Helvetica, sans-serif; font-size: 9.5pt; color: #111; margin: 0; }
    /* Una hoja A4 por orden con márgenes de 8 mm. */
    .hoja { break-after: page; position: relative; isolation: isolate; min-height: 270mm;
      padding: 3mm 2mm 4mm; box-sizing: border-box; }
    .hoja:last-child { break-after: auto; }
    .hoja::before { content: ""; position: absolute; top: 300px; left: 50%; width: 380px;
      height: 450px; transform: translateX(-50%); z-index: -1;
      background: center / contain no-repeat; opacity: .09; pointer-events: none; }
    ${marcaAgua ? `.hoja::before { background-image: url("${marcaAgua}"); }` : ''}
    /* Barras azul marino y doradas en las esquinas */
    .barra { position: absolute; height: 9px; width: 34%; }
    .barra.arriba { top: 0; }
    .barra.abajo { bottom: 0; }
    .barra.izquierda { left: 0; background: linear-gradient(90deg, #0b2a5b 70%, #d4a62a 70%);
      clip-path: polygon(0 0, 100% 0, 96% 100%, 0 100%); }
    .barra.derecha { right: 0; background: linear-gradient(90deg, #d4a62a 30%, #0b2a5b 30%);
      clip-path: polygon(4% 0, 100% 0, 100% 100%, 0 100%); }
    .encabezado { text-align: center; }
    .logo { width: 210px; height: 74px; margin: 0 auto 6px; background: center / contain no-repeat; }
    ${logo ? `.logo { background-image: url("${logo}"); }` : ''}
    .encabezado h1 { font-size: 13pt; margin: 0 0 2px; color: #0b2a5b; }
    .encabezado p { margin: 1px 0; font-size: 8pt; }
    .encabezado h2 { font-size: 10pt; margin: 3px 0 0; color: #0b2a5b; }
    /* Cuadro del ticket alineado al ancho del formulario */
    .ticket { margin: 10px 0; border: 1px solid #555; }
    .ticket-cabecera { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid #bbb; }
    .ticket-fecha { padding: 4px 8px; border-left: 1px solid #bbb; display: flex;
      align-items: center; gap: 5px; }
    .ticket-numero { background: #dbe6f5; padding: 4px 8px; font-weight: bold;
      color: #0b2a5b; font-size: 10pt; }
    .ticket-numero span { color: #c41d1d; }
    .ticket-fila { padding: 3px 8px; border-bottom: 1px solid #bbb; }
    .ticket-fila:last-child { border-bottom: none; }
    /* Caso prioritario (067): marca roja junto a la prioridad */
    .caso-prioritario { margin-left: 10px; padding: 0 6px; border: 1.5px solid #b91c1c; color: #b91c1c; font-weight: bold; font-size: 0.9em; letter-spacing: 0.04em; }
    h3 { font-size: 9.5pt; margin: 6px 0 3px; color: #0b2a5b; }
    .cuadro { border: 1px solid #555; }
    .cuadro .dato, .cuadro .renglon { border-bottom: 1px solid #bbb; padding: 2px 7px; min-height: 13px; }
    .cuadro > .dato:last-child, .cuadro > .renglon:last-child { border-bottom: none; }
    .dato { display: flex; align-items: baseline; gap: 5px; flex-wrap: wrap; }
    .dato b { white-space: nowrap; }
    .dato .lleno { flex: 1; }
    .dato .raya { flex: 1; border-bottom: 1px solid #555; min-width: 60px; height: 11px; }
    .dato .raya.corta, .dato .lleno.corta { flex: 1 1 50px; min-width: 50px; }
    .dato.mitad .raya { flex: 0 0 45%; }
    .dato.largo .lleno { white-space: pre-wrap; }
    .dato.una-linea { flex-wrap: nowrap; overflow: hidden; }
    .ticket-fila { white-space: nowrap; }
    .dos { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .tres { display: grid; grid-template-columns: 1.35fr 1fr 1.35fr; border-bottom: 1px solid #bbb; }
    .tres .dato { display: block; }
    .tres .dato b { margin-right: 5px; }
    .tres .dato .lleno { overflow-wrap: anywhere; }
    .tres .dato .raya { display: inline-block; min-width: 25px; }
    .tres .dato { border-bottom: none !important; }
    .opcion { display: inline-flex; align-items: center; gap: 3px; margin-right: 7px; white-space: nowrap; }
    .casilla { display: inline-block; width: 9px; height: 9px; border: 1px solid #333; position: relative; }
    /* La X se dibuja con dos diagonales (no con una letra): queda centrada con cualquier fuente */
    .casilla.marcada { background:
      linear-gradient(45deg, transparent 43%, #0b2a5b 43%, #0b2a5b 57%, transparent 57%),
      linear-gradient(-45deg, transparent 43%, #0b2a5b 43%, #0b2a5b 57%, transparent 57%); }
    /* Firmas: un cuadro por firma con el título centrado arriba, el espacio en blanco para la firma
       electrónica y abajo quién firma */
    .firmas { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; break-inside: avoid; }
    .firma { border: 1px solid #555; display: flex; flex-direction: column; }
    .seccion-firmas { break-inside: avoid; }
    /* Espacio para firmar con su linea abajo, sobre el nombre de quien firma */
    .firma-espacio { min-height: 25mm; margin: 1mm 5mm 0; flex: 1; border-bottom: 1px solid #333; }
    .firma-titulo { text-align: center; font-weight: bold; font-size: 8pt; padding: 4px 3px;
      min-height: 2.4em; display: flex; align-items: center; justify-content: center;
      border-bottom: 1px solid #555; color: #0b2a5b; }
    .firma-pie { margin-top: auto; min-height: 11mm; box-sizing: border-box;
      padding: 1mm 2mm 2mm; font-size: 8pt; text-align: center; line-height: 1.15; overflow-wrap: anywhere; }
    .firma-pie .dato { margin-top: 3px; }
    /* El nombre escrito en la vista, con sus saltos de linea */
    .nombre-firma { white-space: pre-line; }
    .opcion input { margin: 0 3px 0 0; width: 11px; height: 11px; vertical-align: middle; }
    .dato .campo-hoja.corta { flex: 1 1 50px; min-width: 50px; }
    .ci-firma { display: flex; align-items: baseline; justify-content: center; gap: 3px; margin-top: 2px; }
  </style></head><body>
    ${ordenes.map((o) => hoja(o, firmas, editable, edicion)).join('')}
  </body></html>`
}
