// Informe tecnico de equipos (pedido de Rosa, 2026-11-16): el mismo diseno del modelo que usa TICs
// ("Informe Tecnico.pdf"), para los 7 tipos de cambio o dano y para el GENERAL con varios equipos.
// Solo arma el HTML de la hoja A4: no toca la base. Lo usa el proceso principal para el PDF y tiene
// pruebas. Los nombres de las personas los escribe el tecnico: aqui no hay ninguno.

export interface EquipoInforme {
  codigo: string
  // La pieza o el equipo, por ejemplo "FUENTE DE PODER"
  equipo: string
  marcaModelo: string
  novedad: string
}

export interface DatosInformeTecnico {
  // El codigo que escribe el tecnico, por ejemplo FA-JI-H (migracion 046)
  codigo: string
  // El numero completo, por ejemplo FA-JI-H-2026-0001-O. Lo arma el proceso principal con el numero
  // que aparta la base al guardar; lo que mande la pantalla no se usa.
  numero: string
  // AAAA-MM-DD
  fecha: string
  ciudad: string
  paraNombre: string
  paraCargo: string
  asunto: string
  antecedente: string
  desarrollo: string
  equipos: EquipoInforme[]
  // El parrafo que va despues de la tabla
  analisis: string
  conclusion: string
  recomendacion: string
  firmaNombre: string
  firmaGrado: string
  firmaCargo: string
}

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

// "2026-10-20" pasa a "20 de octubre del 2026", como en el modelo
export function fechaInforme(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number)
  if (!a || !m || !d || m < 1 || m > 12) return fecha
  return `${d} de ${MESES[m - 1]} del ${a}`
}

const escapar = (texto: string): string =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Parrafos del texto (Rosa, 2026-11-18): una linea en blanco separa un parrafo; los saltos de linea
// sueltos (por ejemplo al pegar un texto copiado de un PDF o de Word) se unen como texto corrido,
// para que el parrafo quede justificado y sin cortes raros.
const bloques = (texto: string): string[] =>
  texto
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((p) =>
      p
        .split('\n')
        .map((linea) => linea.trim())
        .join(' ')
        .trim()
    )
    .filter(Boolean)

const parrafos = (texto: string): string =>
  bloques(texto)
    .map((p) => `<p>${escapar(p)}</p>`)
    .join('')

// El antecedente va como vinetas: una por parrafo, no una por linea
const vinetas = (texto: string): string => {
  const lista = bloques(texto)
  return lista.length ? `<ul>${lista.map((l) => `<li>${escapar(l)}</li>`).join('')}</ul>` : ''
}

// La marca y el modelo en dos lineas, como en el modelo ("ATX875W" y "ALTEK")
const marcaModelo = (texto: string): string =>
  escapar(texto)
    .split('\n')
    .flatMap((linea) => linea.split('/').map((parte) => parte.trim()))
    .filter(Boolean)
    .join('<br>')

export function htmlInformeTecnico(d: DatosInformeTecnico, sello: string): string {
  const filas = d.equipos
    .map(
      (e, i) => `<tr>
        <td class="centro">${i + 1}</td>
        <td class="centro">${escapar(e.codigo)}</td>
        <td class="centro">${escapar(e.equipo.toUpperCase())}</td>
        <td class="centro">${marcaModelo(e.marcaModelo)}</td>
        <td class="centro">${escapar(e.novedad)}</td>
      </tr>`
    )
    .join('')
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { margin: 25mm 30mm 25mm 30mm; }
    /* Tamaños en puntos, como el documento de Word de TICs (Rosa, 2026-11-17): "FUERZA AÉREA" 19 y "DIRECCIÓN DE LA
       ADMINISTRACIÓN CENTRAL" 14; el resto del encabezado 12, el cuerpo 11 y la tabla 10, en Times New Roman. */
    /* Interlineado sencillo (1,0 en Word, Rosa 2026-11-17): con Times New Roman equivale a 1,15 */
    body { font-family: "Times New Roman", Times, serif; font-size: 11pt; line-height: 1.15; color: #000; margin: 0; }
    .cabecera { text-align: center; }
    .cabecera img { height: 78px; }
    .cabecera h1 { font-size: 19pt; margin: 6px 0 0; }
    .cabecera h2 { font-size: 14pt; margin: 0; }
    .cabecera .informe { font-size: 12pt; font-weight: bold; text-decoration: underline; margin: 16px 0; }
    .numero { text-align: center; font-weight: bold; font-size: 12pt; margin: 18px 0; }
    .fecha { text-align: right; font-weight: bold; font-size: 12pt; margin: 0 0 22px; }
    .para { display: grid; grid-template-columns: 110px 1fr; row-gap: 14px; margin: 0 0 18px 18px; }
    .para b.etiqueta { font-size: 11pt; }
    /* Un título nunca queda solo al final de una hoja: pasa con su texto a la siguiente */
    h3 { font-size: 11pt; margin: 16px 0 8px; break-after: avoid; page-break-after: avoid; }
    .tabla-titulo { break-after: avoid; page-break-after: avoid; }
    h3 span { display: inline-block; width: 28px; }
    .seccion { margin-left: 28px; text-align: justify; }
    .seccion p { margin: 0 0 8px; }
    .seccion ul { margin: 0 0 8px; padding-left: 26px; }
    .tabla-titulo { font-weight: bold; margin: 10px 0 4px; }
    table { width: 100%; border-collapse: collapse; margin: 0 0 12px; page-break-inside: auto; }
    th, td { border: 1px solid #000; padding: 3px 5px; font-size: 10pt; vertical-align: middle; }
    th { font-weight: bold; text-align: center; }
    td.centro { text-align: center; }
    tr { page-break-inside: avoid; }
    .firma { margin: 70px 0 0 28px; page-break-inside: avoid; }
  </style></head><body>
    <div class="cabecera">
      ${sello ? `<img src="${sello}" alt="">` : ''}
      <h1>FUERZA AÉREA</h1>
      <h2>DIRECCIÓN DE LA ADMINISTRACIÓN CENTRAL</h2>
      <div class="informe">INFORME</div>
    </div>
    <div class="numero">Nro. ${escapar(d.numero)}</div>
    <div class="fecha">${escapar(d.ciudad)}, ${escapar(fechaInforme(d.fecha))}</div>
    <div class="para">
      <b class="etiqueta">PARA:</b>
      <div>${escapar(d.paraNombre)}<br><b>${escapar(d.paraCargo.toUpperCase())}</b></div>
      <b class="etiqueta">ASUNTO:</b>
      <div>${escapar(d.asunto)}. -</div>
    </div>

    <h3><span>1.</span>ANTECEDENTE</h3>
    <div class="seccion">${vinetas(d.antecedente)}</div>

    <h3><span>2.</span>DESARROLLO</h3>
    <div class="seccion">
      ${parrafos(d.desarrollo)}
      <div class="tabla-titulo">Tabla nro. 1</div>
    </div>
    <table>
      <colgroup><col style="width:7%"><col style="width:22%"><col style="width:26%">
        <col style="width:20%"><col style="width:25%"></colgroup>
      <thead><tr><th>ORD.</th><th>CÓDIGO DEL BIEN</th><th>EQUIPO</th><th>MARCA / MODELO</th><th>NOVEDAD</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
    <div class="seccion">${parrafos(d.analisis)}</div>

    <h3><span>3.</span>CONCLUSIÓN</h3>
    <div class="seccion">${parrafos(d.conclusion)}</div>

    <h3><span>4.</span>RECOMENDACIÓN</h3>
    <div class="seccion">${parrafos(d.recomendacion)}</div>

    <div class="firma">
      ${escapar(d.firmaNombre)}<br>${escapar(d.firmaGrado)}<br><b>${escapar(d.firmaCargo.toUpperCase())}</b>
    </div>
  </body></html>`
}

// El numero completo del informe (046): el codigo del tecnico, el ano, el numero de 4 cifras y "-O"
export const numeroInforme = (codigo: string, anio: number, n: number): string =>
  `${codigo.trim().toUpperCase()}-${anio}-${String(n).padStart(4, '0')}-O`

// Nombre del archivo: "Informe tecnico FA-JI-H-2026-0105-O", sin lo que Windows no acepta
export const nombreInformeTecnico = (d: DatosInformeTecnico): string =>
  `Informe técnico ${d.numero || d.asunto}`.replace(/[\\/:*?"<>|]/g, '-').trim()
