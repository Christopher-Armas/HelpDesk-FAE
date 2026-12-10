// Lectura del Excel o CSV del escalafon (Actualizar escalafon, migracion 021; CSV desde el
// 2026-11-05).
// Reglas de limpieza aprendidas con el Excel del 22-dic-2025 (bitacora, "Limpieza del escalafon"):
// - Excel quita el 0 inicial: una cedula de 9 digitos se completa con un 0 adelante.
// - Telefonos con la letra O en vez de cero, espacios, guiones, varios numeros en la misma celda y
//   valores basura (SN, S/N, NA, -1, 0000000). Si no queda un telefono valido, se deja vacio.
// - Nombres con espacios dobles.
// Las columnas se buscan por su titulo, no por su posicion: asi sirve tambien si el Excel nuevo trae
// mas columnas o en otro orden.
import { revisarCedula } from './cedula'
import { telefonoValido } from './telefono'

export interface FilaEscalafon {
  cedula: string
  nombres: string
  sexo: string
  telefono: string | null
  grado: string
  reparto: string
}

export interface ErrorFilaEscalafon {
  // Numero de fila en el Excel, como lo ve el usuario
  fila: number
  cedula: string
  // Como viene en el archivo, para saber de quien es la fila aunque la cedula este mal
  nombres: string
  motivo: string
}

// apellidos: solo si el archivo trae APELLIDOS y NOMBRES en columnas separadas; se juntan
type Dato = 'cedula' | 'nombres' | 'apellidos' | 'sexo' | 'telefono' | 'grado' | 'reparto'

// Reconoce el titulo de cada dato, ya sin tildes, espacios, numeros ni signos ("N° CEDULA" queda
// "NCEDULA", "TELEFONO CELULAR" queda "TELEFONOCELULAR"). Acepta las formas que suelen traer los
// Excel del personal, no solo las del Excel del 22-dic-2025.
const TITULOS: Record<Dato, (t: string) => boolean> = {
  cedula: (t) =>
    t.includes('CEDULA') ||
    ['CI', 'CC', 'IDENTIFICACION', 'NIDENTIFICACION', 'NUMERODEIDENTIFICACION'].includes(t),
  nombres: (t) =>
    [
      'NOMBRES',
      'NOMBRE',
      'APELLIDOSYNOMBRES',
      'NOMBRESYAPELLIDOS',
      'APELLIDOSNOMBRES',
      'NOMBRESAPELLIDOS',
      'NOMBRESCOMPLETOS',
      'NOMBRECOMPLETO'
    ].includes(t),
  apellidos: (t) => t === 'APELLIDOS' || t === 'APELLIDO',
  sexo: (t) => t === 'SEXO' || t === 'GENERO',
  telefono: (t) =>
    t.startsWith('TELEF') ||
    t.startsWith('CELULAR') ||
    ['TELF', 'TLF', 'MOVIL', 'NUMERODECELULAR', 'CONTACTO'].includes(t),
  grado: (t) => t.startsWith('GRADO'),
  reparto: (t) => t.startsWith('REPARTO') || t === 'UNIDAD'
}
const OBLIGATORIOS: Dato[] = ['cedula', 'nombres', 'sexo', 'grado', 'reparto']
const NOMBRE_DATO: Record<Dato, string> = {
  cedula: 'CEDULA',
  nombres: 'NOMBRES',
  apellidos: 'APELLIDOS',
  sexo: 'SEXO',
  telefono: 'TELEF.',
  grado: 'GRADO',
  reparto: 'REPARTO'
}

const sinTildes = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '')

const titulo = (texto: string): string =>
  sinTildes(texto)
    .toUpperCase()
    .replace(/[^A-Z]/g, '')

export type Columnas = Partial<Record<Dato, number>>

// Columnas de una fila de titulos. Si un titulo se repite (celdas unidas), vale la primera.
export function columnasDe(encabezado: string[]): Columnas {
  const columnas: Columnas = {}
  encabezado.forEach((texto, i) => {
    const t = titulo(texto)
    if (!t) return
    for (const dato of Object.keys(TITULOS) as Dato[]) {
      if (columnas[dato] === undefined && TITULOS[dato](t)) {
        columnas[dato] = i
        break
      }
    }
  })
  return columnas
}

export const columnasCompletas = (c: Columnas): boolean =>
  OBLIGATORIOS.every((dato) => c[dato] !== undefined)

export const columnasQueFaltan = (c: Columnas): string[] =>
  OBLIGATORIOS.filter((dato) => c[dato] === undefined).map((dato) => NOMBRE_DATO[dato])

// Cuantas filas de arriba se revisan buscando los titulos (el Excel del 22-dic-2025 los tiene en la
// fila 4, debajo de "FUERZA AEREA ECUATORIANA" y "ESCALAFON...")
export const FILAS_PARA_BUSCAR_TITULOS = 30

export type BusquedaTitulos =
  | { encontrada: true; columnas: Columnas; fila: number }
  // fila y faltan: la fila que mas se parecio a los titulos, para decir que le falta
  | { encontrada: false; fila: number | null; faltan: string[] }

// Busca la fila de titulos entre las primeras filas. primerNumero: el numero de fila (como lo ve
// el usuario) de filas[0].
export function buscarTitulos(filas: string[][], primerNumero = 1): BusquedaTitulos {
  let mejor: { fila: number; columnas: Columnas; cuantas: number } | null = null
  for (let i = 0; i < Math.min(filas.length, FILAS_PARA_BUSCAR_TITULOS); i++) {
    const columnas = columnasDe(filas[i])
    if (columnasCompletas(columnas)) return { encontrada: true, columnas, fila: primerNumero + i }
    const cuantas = OBLIGATORIOS.filter((d) => columnas[d] !== undefined).length
    if (cuantas > 0 && (!mejor || cuantas > mejor.cuantas)) {
      mejor = { fila: primerNumero + i, columnas, cuantas }
    }
  }
  return mejor
    ? { encontrada: false, fila: mejor.fila, faltan: columnasQueFaltan(mejor.columnas) }
    : { encontrada: false, fila: null, faltan: columnasQueFaltan({}) }
}

// Mensaje para cuando el archivo no tiene los titulos del escalafon
export function mensajeSinTitulos(b: { fila: number | null; faltan: string[] }): string {
  const lista = `CEDULA, NOMBRES (o APELLIDOS y NOMBRES), SEXO, GRADO y REPARTO, y si hay, TELEF.`
  return b.fila === null
    ? `No se encontraron los títulos del escalafón en las primeras ${FILAS_PARA_BUSCAR_TITULOS} filas. ` +
        `El archivo debe tener una fila de títulos con: ${lista}`
    : `La fila ${b.fila} parece la de títulos, pero le falta: ${b.faltan.join(', ')}. ` +
        `Debe tener: ${lista}`
}

// Excel a veces deja un numero largo como "1712345675.0" o "1.71234568E+09" (sobre todo al guardar
// en CSV): se vuelve a escribir con todas sus cifras. Lo demas se deja igual.
function numeroCompleto(valor: string): string {
  const t = valor.trim()
  if (/^\d+[.,]0+$/.test(t)) return t.replace(/[.,]0+$/, '')
  if (/^\d+(?:[.,]\d+)?E\+?\d+$/i.test(t)) {
    const n = Number(t.replace(',', '.'))
    if (Number.isFinite(n) && n < 1e15) return n.toFixed(0)
  }
  return t
}

export function normalizarCedula(valor: string): string {
  const digitos = numeroCompleto(valor).replace(/\D/g, '')
  return digitos.length === 9 ? `0${digitos}` : digitos
}

const BASURA = ['SN', 'S/N', 'NA', 'N/A', 'NO', 'NINGUNO', '-1']

// Devuelve el primer telefono valido de la celda, o null
export function normalizarTelefono(valor: string): string | null {
  const texto = numeroCompleto(valor).toUpperCase()
  if (!texto || BASURA.includes(texto)) return null
  for (const parte of texto.split(/[/,;]| Y /)) {
    let digitos = parte.replace(/O/g, '0').replace(/\D/g, '')
    // Excel tambien le quita el 0 al telefono
    if (digitos.length === 9 && digitos.startsWith('9')) digitos = `0${digitos}`
    if (digitos.length === 8 && /^[2-7]/.test(digitos)) digitos = `0${digitos}`
    if (telefonoValido(digitos)) return digitos
  }
  return null
}

export function normalizarSexo(valor: string): 'M' | 'F' | null {
  const t = titulo(valor)
  if (t === 'M' || t === 'MASCULINO' || t === 'HOMBRE') return 'M'
  if (t === 'F' || t === 'FEMENINO' || t === 'MUJER') return 'F'
  return null
}

const limpiarTexto = (valor: string): string => valor.trim().replace(/\s+/g, ' ').toUpperCase()

// Revisa las filas de datos (debajo de los titulos). numeroPrimeraFila: la fila del Excel donde
// empiezan los datos, para que los errores digan la fila que ve el usuario.
// Las filas totalmente vacias se saltan. Una cedula repetida se carga una sola vez.
export function revisarFilas(
  filas: string[][],
  columnas: Columnas,
  numeroPrimeraFila: number
): { validas: FilaEscalafon[]; errores: ErrorFilaEscalafon[] } {
  const validas: FilaEscalafon[] = []
  const errores: ErrorFilaEscalafon[] = []
  const vistas = new Map<string, number>()
  const celda = (fila: string[], dato: Dato): string => {
    const i = columnas[dato]
    return i === undefined ? '' : (fila[i] ?? '')
  }

  filas.forEach((fila, i) => {
    const numero = numeroPrimeraFila + i
    if (fila.every((v) => !v.trim())) return
    const cedula = normalizarCedula(celda(fila, 'cedula'))
    // Si el archivo trae APELLIDOS y NOMBRES en columnas separadas, van juntos como en el escalafon
    const nombres = limpiarTexto(`${celda(fila, 'apellidos')} ${celda(fila, 'nombres')}`)
    const error = (motivo: string): void => {
      errores.push({ fila: numero, cedula, nombres, motivo })
    }

    const revision = revisarCedula(cedula)
    if (!cedula) return error('Sin cédula.')
    if (!revision.valida) return error(`Cédula inválida: ${revision.motivo}`)
    const anterior = vistas.get(cedula)
    if (anterior !== undefined) return error(`Cédula repetida (ya está en la fila ${anterior}).`)

    const grado = limpiarTexto(celda(fila, 'grado'))
    const reparto = limpiarTexto(celda(fila, 'reparto'))
    const sexo = normalizarSexo(celda(fila, 'sexo'))
    if (!nombres) return error('Sin nombres.')
    if (nombres.length > 200) return error('Los nombres tienen más de 200 caracteres.')
    if (!grado) return error('Sin grado.')
    if (grado.length > 80) return error('El grado tiene más de 80 caracteres.')
    if (!reparto) return error('Sin reparto.')
    if (reparto.length > 150) return error('El reparto tiene más de 150 caracteres.')
    if (!sexo) return error(`Sexo desconocido: "${celda(fila, 'sexo').trim()}" (debe ser M o F).`)

    vistas.set(cedula, numero)
    validas.push({
      cedula,
      nombres,
      sexo,
      telefono: normalizarTelefono(celda(fila, 'telefono')),
      grado,
      reparto
    })
  })
  return { validas, errores }
}
