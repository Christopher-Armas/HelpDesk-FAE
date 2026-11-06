// Lectura del inventario de equipos (Control de equipos, migración 033). Sirve para la hoja
// "4. Equipos Informáticos" de la plantilla de activos de información y para lo que exporte OCS
// Inventory: las columnas se buscan por su título, en cualquier orden y con más columnas.
// El ID EQUIPO (código del bien, el sticker) identifica a cada equipo: es el mismo código que se
// anota en los tickets (migración 022), así los tickets se unen con su equipo.

export type DatoEquipo =
  | 'codigo'
  | 'serial'
  | 'marca'
  | 'modelo'
  | 'nombre'
  | 'mac'
  | 'ip'
  | 'sistema'
  | 'almacenamiento'
  | 'procesador'
  | 'memoria'
  | 'ubicacion'
  | 'area'
  | 'responsable'

export type ColumnasInventario = Partial<Record<DatoEquipo, number>>

export interface FilaInventario {
  codigo: string
  serial: string | null
  marca: string | null
  modelo: string | null
  nombre: string | null
  mac: string | null
  ip: string | null
  sistema: string | null
  almacenamiento: string | null
  procesador: string | null
  memoria: string | null
  ubicacion: string | null
  area: string | null
  // El responsable como viene en el archivo ("SUBS CARLOS TOAPANTA")
  responsable: string | null
}

export interface ErrorFilaInventario {
  fila: number
  codigo: string
  motivo: string
}

const sinTildes = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '')
const titulo = (texto: string): string =>
  sinTildes(texto)
    .toUpperCase()
    .replace(/[^A-Z]/g, '')

// Títulos aceptados, ya sin tildes, espacios ni signos. El orden importa: "DIRECCION IP" es la IP y
// no la ubicación, por eso la IP se revisa antes.
const TITULOS: [DatoEquipo, (t: string) => boolean][] = [
  ['codigo', (t) => ['IDEQUIPO', 'CODIGO', 'CODIGODELBIEN', 'CODIGOEQUIPO', 'IDBIEN'].includes(t)],
  ['serial', (t) => ['SERIAL', 'SERIE', 'NUMERODESERIE', 'NSERIE', 'SSN'].includes(t)],
  ['marca', (t) => t === 'MARCA' || t === 'FABRICANTE' || t === 'SMANUFACTURER'],
  ['modelo', (t) => t === 'MODELO' || t === 'SMODEL'],
  ['mac', (t) => t === 'MAC' || t === 'DIRECCIONMAC' || t === 'MACADDR'],
  ['ip', (t) => t === 'IP' || t === 'DIRECCIONIP' || t === 'IPADDR'],
  ['nombre', (t) => ['NOMBRE', 'NOMBREDELEQUIPO', 'NOMBREEQUIPO', 'HOSTNAME', 'NAME'].includes(t)],
  ['sistema', (t) => ['SISTEMAOPERATIVO', 'SO', 'OS', 'OSNAME'].includes(t)],
  ['almacenamiento', (t) => ['ALMACENAMIENTO', 'DISCO', 'DISCODURO'].includes(t)],
  ['procesador', (t) => ['PROCESADOR', 'CPU', 'PROCESSORT'].includes(t)],
  ['memoria', (t) => ['MEMORIA', 'RAM', 'MEMORY', 'MEMORIARAM'].includes(t)],
  ['ubicacion', (t) => ['UBICACION', 'DIRECTORIA', 'DIRECCION'].includes(t)],
  ['area', (t) => ['AREAASIGNADA', 'AREA', 'SECCION', 'DEPARTAMENTO'].includes(t)],
  ['responsable', (t) => ['RESPONSABLE', 'USUARIO', 'CUSTODIO', 'ASIGNADOA'].includes(t)]
]

// Columnas de una fila de títulos. Si un título se repite (celdas unidas), vale la primera.
export function columnasInventario(encabezado: string[]): ColumnasInventario {
  const columnas: ColumnasInventario = {}
  encabezado.forEach((texto, i) => {
    const t = titulo(texto)
    if (!t) return
    for (const [dato, reconoce] of TITULOS) {
      if (columnas[dato] === undefined && reconoce(t)) {
        columnas[dato] = i
        break
      }
    }
  })
  return columnas
}

// Hace falta el ID EQUIPO y al menos el serial, la marca o el modelo: así no se toma por inventario
// otra tabla que también tenga un "ID" (servicios, aplicaciones...)
const completas = (c: ColumnasInventario): boolean =>
  c.codigo !== undefined &&
  (c.serial !== undefined || c.marca !== undefined || c.modelo !== undefined)

const faltan = (c: ColumnasInventario): string[] => [
  ...(c.codigo === undefined ? ['ID EQUIPO'] : []),
  ...(c.serial === undefined && c.marca === undefined && c.modelo === undefined
    ? ['SERIAL, MARCA o MODELO']
    : [])
]

export type BusquedaInventario =
  | { encontrada: true; columnas: ColumnasInventario; fila: number }
  | { encontrada: false; fila: number | null; faltan: string[] }

export function buscarTitulosInventario(filas: string[][], primerNumero = 1): BusquedaInventario {
  let mejor: { fila: number; columnas: ColumnasInventario; cuantas: number } | null = null
  filas.forEach((f, i) => {
    const columnas = columnasInventario(f)
    const cuantas = Object.keys(columnas).length
    if (!mejor || cuantas > mejor.cuantas) mejor = { fila: primerNumero + i, columnas, cuantas }
  })
  const elegida = mejor as { fila: number; columnas: ColumnasInventario; cuantas: number } | null
  if (elegida && completas(elegida.columnas)) {
    return { encontrada: true, columnas: elegida.columnas, fila: elegida.fila }
  }
  return elegida && elegida.cuantas > 0
    ? { encontrada: false, fila: elegida.fila, faltan: faltan(elegida.columnas) }
    : { encontrada: false, fila: null, faltan: faltan({}) }
}

export function mensajeSinTitulosInventario(b: { fila: number | null; faltan: string[] }): string {
  const lista = 'ID EQUIPO y al menos SERIAL, MARCA o MODELO (y, si hay, MAC, IP, RESPONSABLE…)'
  return b.fila === null
    ? `No se encontraron los títulos del inventario. Debe tener una fila de títulos con ${lista}.`
    : `La fila ${b.fila} parece la de títulos, pero le falta: ${b.faltan.join(', ')}. Debe tener ${lista}.`
}

const limpio = (valor: string | undefined, maximo: number): string | null => {
  const t = (valor ?? '').trim().replace(/\s+/g, ' ')
  return t ? t.slice(0, maximo) : null
}

// El código como lo guarda la base (igual que tickets.equipo_codigo, migración 022): en MAYÚSCULAS,
// con un solo espacio. Un número largo que Excel dejó como "34417185.0" vuelve a sus cifras.
export function normalizarCodigo(valor: string): string {
  let t = valor.trim().replace(/\s+/g, ' ').toUpperCase()
  if (/^\d+[.,]0+$/.test(t)) t = t.replace(/[.,]0+$/, '')
  return t
}

// Lo que se escribe en la columna del código cuando el equipo no tiene sticker ("S/N", "N/A",
// "EQ. NUEVO", "PERSONAL"...). No es un código: si se tomara, todos esos equipos serían uno solo.
const SIN_CODIGO =
  /^(S\/?N|SN|N\/?A|NA|NINGUNO|SIN CODIGO|SIN CÓDIGO|EQ\.? NUEVO|NUEVO|PERSONAL|-+|\.+|X+|0+)$/

// Revisa las filas de datos. numeroPrimeraFila: la fila del archivo donde empiezan, para que los
// errores digan la fila que ve el usuario. Las filas vacías se saltan.
export function revisarInventario(
  filas: string[][],
  columnas: ColumnasInventario,
  numeroPrimeraFila: number
): { validas: FilaInventario[]; errores: ErrorFilaInventario[] } {
  const validas: FilaInventario[] = []
  const errores: ErrorFilaInventario[] = []
  const vistos = new Map<string, number>()
  const celda = (fila: string[], dato: DatoEquipo): string => {
    const i = columnas[dato]
    return i === undefined ? '' : (fila[i] ?? '')
  }

  filas.forEach((fila, i) => {
    const numero = numeroPrimeraFila + i
    if (fila.every((v) => !String(v ?? '').trim())) return
    const codigo = normalizarCodigo(celda(fila, 'codigo'))
    const error = (motivo: string): void => {
      errores.push({ fila: numero, codigo, motivo })
    }
    if (!codigo) return error('Sin ID EQUIPO.')
    if (SIN_CODIGO.test(codigo)) {
      return error(`Sin ID EQUIPO (dice "${codigo}"): póngale el código del bien en el archivo.`)
    }
    if (/\d\s*[GMT]B$/.test(codigo))
      return error('El ID EQUIPO parece una capacidad (GB): ¿columna corrida?')
    if (codigo.length > 30) return error('El ID EQUIPO tiene más de 30 caracteres.')
    const anterior = vistos.get(codigo)
    if (anterior !== undefined) return error(`ID EQUIPO repetido (ya está en la fila ${anterior}).`)
    vistos.set(codigo, numero)
    validas.push({
      codigo,
      serial: limpio(celda(fila, 'serial'), 80)?.toUpperCase() ?? null,
      marca: limpio(celda(fila, 'marca'), 80)?.toUpperCase() ?? null,
      modelo: limpio(celda(fila, 'modelo'), 120),
      nombre: limpio(celda(fila, 'nombre'), 120),
      mac: limpio(celda(fila, 'mac'), 30)?.toUpperCase() ?? null,
      ip: limpio(celda(fila, 'ip'), 45),
      sistema: limpio(celda(fila, 'sistema'), 120),
      almacenamiento: limpio(celda(fila, 'almacenamiento'), 60),
      procesador: limpio(celda(fila, 'procesador'), 120),
      memoria: limpio(celda(fila, 'memoria'), 60),
      ubicacion: limpio(celda(fila, 'ubicacion'), 100)?.toUpperCase() ?? null,
      area: limpio(celda(fila, 'area'), 100)?.toUpperCase() ?? null,
      responsable: limpio(celda(fila, 'responsable'), 150)?.toUpperCase() ?? null
    })
  })
  return { validas, errores }
}

// Palabras de un nombre, en MAYÚSCULAS y sin tildes (la Ñ se queda)
export const palabrasNombre = (texto: string): string[] =>
  texto
    .toUpperCase()
    .normalize('NFD')
    .replace(/Ñ/g, 'Ñ')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^A-ZÑ]+/)
    .filter((p) => p.length > 1)

export interface PersonaParaCruce {
  cedula: string
  palabras: Set<string>
}

// Busca al responsable en el escalafón por su nombre ("SUBS CARLOS TOAPANTA"): sin el grado, cada
// palabra tiene que estar en los nombres de la persona. Devuelve la cédula si hay una sola persona,
// 'varias' si hay más de una (hay que elegirla a mano) o null si no hay ninguna.
export function cruzarResponsable(
  texto: string,
  personas: PersonaParaCruce[],
  grados: Set<string>
): string | 'varias' | null {
  const palabras = palabrasNombre(texto).filter((p) => !grados.has(p))
  if (palabras.length < 2) return null
  const encontradas = personas.filter((p) => palabras.every((w) => p.palabras.has(w)))
  if (encontradas.length === 1) return encontradas[0].cedula
  return encontradas.length > 1 ? 'varias' : null
}
