// Registro de errores de cada PC (2026-11-19, idea tomada de otro programa que guarda los errores de
// cada cliente en un archivo): cuando algo falla en otra PC, se ve que paso sin adivinar.
// Aqui lo que no depende de Electron: tapar datos personales y leer las lineas del archivo.

export type NivelRegistro = 'INICIO' | 'AVISO' | 'ERROR'

export interface EntradaRegistro {
  fecha: string
  nivel: NivelRegistro
  donde: string
  que: string
}

const esPalabra = (caracter: string): boolean => {
  const codigo = caracter.charCodeAt(0)
  return (
    (codigo >= 48 && codigo <= 57) ||
    (codigo >= 65 && codigo <= 90) ||
    (codigo >= 97 && codigo <= 122) ||
    caracter === '_'
  )
}

function taparCorreos(texto: string): string {
  let resultado = ''
  let cursor = 0

  for (let i = 0; i < texto.length; i++) {
    if (texto[i] !== '@') continue

    let inicio = i
    while (
      inicio > cursor &&
      (esPalabra(texto[inicio - 1]) || '._+-'.includes(texto[inicio - 1]))
    ) {
      inicio--
    }

    let fin = i + 1
    while (fin < texto.length && (esPalabra(texto[fin]) || '.-'.includes(texto[fin]))) fin++
    while (fin > i + 1 && texto[fin - 1] === '.') fin--

    const etiquetas = texto.slice(i + 1, fin).split('.')
    if (inicio === i || etiquetas.length < 2 || etiquetas.some((etiqueta) => !etiqueta)) continue

    resultado += `${texto.slice(cursor, inicio)}[correo]`
    cursor = fin
  }

  return resultado + texto.slice(cursor)
}

// El archivo queda en la PC y se puede mandar a TICs: no lleva datos personales. Un error de la
// base puede traer el valor que fallo (por ejemplo, "Key (cedula)=(1712345678) already exists"), asi
// que se tapan los correos, los numeros largos (cedulas, telefonos, codigos) y los valores entre
// parentesis despues de "=".
export function limpiarDatos(texto: string): string {
  return taparCorreos(texto)
    .replace(/=\([^)]*\)/g, '=(…)')
    .replace(/\d{6,}/g, '[número]')
}

// Una entrada por linea, separada con tabuladores: fecha, nivel, donde y que paso
export function formatearEntrada(e: EntradaRegistro): string {
  const plano = (t: string): string => t.replace(/\s+/g, ' ').trim()
  return [e.fecha, e.nivel, plano(e.donde), plano(limpiarDatos(e.que))].join('\t')
}

export function leerEntradas(texto: string): EntradaRegistro[] {
  return texto
    .split(/\r?\n/)
    .map((l) => l.split('\t'))
    .filter((c) => c.length >= 4 && /^\d{4}-\d{2}-\d{2}/.test(c[0]))
    .map(([fecha, nivel, donde, ...resto]) => ({
      fecha,
      nivel: nivel as NivelRegistro,
      donde,
      que: resto.join(' ')
    }))
}

// Los errores que se le muestran a la persona a proposito ("La cedula no existe") no son fallas:
// son new Error(...) simples o avisos de las funciones de la base (RAISE EXCEPTION, codigo P0001).
// Se anota lo demas: errores de programacion (TypeError...), de la base o del disco.
export function esInesperado(err: unknown): boolean {
  if (!(err instanceof Error)) return true
  const codigo = (err as { code?: unknown }).code
  if (codigo === 'P0001') return false
  return err.constructor !== Error || codigo !== undefined
}
