// Lectura del Excel del escalafón (Actualizar escalafón, migración 021).
// Reglas de limpieza aprendidas con el Excel del 22-dic-2025 (bitácora, "Limpieza del escalafón"):
// - Excel quita el 0 inicial: una cédula de 9 dígitos se completa con un 0 adelante.
// - Teléfonos con la letra O en vez de cero, espacios, guiones, varios números en la misma celda y
//   valores basura (SN, S/N, NA, -1, 0000000). Si no queda un teléfono válido, se deja vacío.
// - Nombres con espacios dobles.
// Las columnas se buscan por su título, no por su posición: así sirve también si el Excel nuevo trae
// más columnas o en otro orden.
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
  // Número de fila en el Excel, como lo ve el usuario
  fila: number
  cedula: string
  motivo: string
}

type Dato = 'cedula' | 'nombres' | 'sexo' | 'telefono' | 'grado' | 'reparto'

// Títulos aceptados para cada dato, sin tildes, espacios ni puntos
const TITULOS: Record<Dato, string[]> = {
  cedula: ['CEDULA', 'CEDULADEIDENTIDAD', 'NUMERODECEDULA', 'CI'],
  nombres: ['NOMBRES', 'APELLIDOSYNOMBRES', 'NOMBRESYAPELLIDOS', 'NOMBRE'],
  sexo: ['SEXO', 'GENERO'],
  telefono: ['TELEF', 'TELEFONO', 'TELF', 'CELULAR', 'TELEFONOS'],
  grado: ['GRADO'],
  reparto: ['REPARTO', 'UNIDAD']
}
const OBLIGATORIOS: Dato[] = ['cedula', 'nombres', 'sexo', 'grado', 'reparto']
const NOMBRE_DATO: Record<Dato, string> = {
  cedula: 'CEDULA',
  nombres: 'NOMBRES',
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

// Columnas de una fila de títulos. Si un título se repite (celdas unidas), vale la primera.
export function columnasDe(encabezado: string[]): Columnas {
  const columnas: Columnas = {}
  encabezado.forEach((texto, i) => {
    const t = titulo(texto)
    for (const dato of Object.keys(TITULOS) as Dato[]) {
      if (columnas[dato] === undefined && TITULOS[dato].includes(t)) columnas[dato] = i
    }
  })
  return columnas
}

export const columnasCompletas = (c: Columnas): boolean =>
  OBLIGATORIOS.every((dato) => c[dato] !== undefined)

export const columnasQueFaltan = (c: Columnas): string[] =>
  OBLIGATORIOS.filter((dato) => c[dato] === undefined).map((dato) => NOMBRE_DATO[dato])

export function normalizarCedula(valor: string): string {
  const digitos = valor.replace(/\D/g, '')
  return digitos.length === 9 ? `0${digitos}` : digitos
}

const BASURA = ['SN', 'S/N', 'NA', 'N/A', 'NO', 'NINGUNO', '-1']

// Devuelve el primer teléfono válido de la celda, o null
export function normalizarTelefono(valor: string): string | null {
  const texto = valor.trim().toUpperCase()
  if (!texto || BASURA.includes(texto)) return null
  for (const parte of texto.split(/[/,;]| Y /)) {
    let digitos = parte.replace(/O/g, '0').replace(/\D/g, '')
    // Excel también le quita el 0 al teléfono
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

// Revisa las filas de datos (debajo de los títulos). numeroPrimeraFila: la fila del Excel donde
// empiezan los datos, para que los errores digan la fila que ve el usuario.
// Las filas totalmente vacías se saltan. Una cédula repetida se carga una sola vez.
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
    const error = (motivo: string): void => {
      errores.push({ fila: numero, cedula, motivo })
    }

    const revision = revisarCedula(cedula)
    if (!cedula) return error('Sin cédula.')
    if (!revision.valida) return error(`Cédula inválida: ${revision.motivo}`)
    const anterior = vistas.get(cedula)
    if (anterior !== undefined) return error(`Cédula repetida (ya está en la fila ${anterior}).`)

    const nombres = limpiarTexto(celda(fila, 'nombres'))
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
