// Registro de errores de cada PC (2026-11-19, idea tomada de otro programa que guarda los errores de
// cada cliente en un archivo): cuando algo falla en otra PC, se ve qué pasó sin adivinar.
// Aquí lo que no depende de Electron: tapar datos personales y leer las líneas del archivo.

export type NivelRegistro = 'INICIO' | 'AVISO' | 'ERROR'

export interface EntradaRegistro {
  fecha: string
  nivel: NivelRegistro
  donde: string
  que: string
}

// El archivo queda en la PC y se puede mandar a TICs: no lleva datos personales. Un error de la
// base puede traer el valor que falló (por ejemplo, "Key (cedula)=(1712345678) already exists"), así
// que se tapan los correos, los números largos (cédulas, teléfonos, códigos) y los valores entre
// paréntesis después de "=".
export function limpiarDatos(texto: string): string {
  return texto
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[correo]')
    .replace(/=\([^)]*\)/g, '=(…)')
    .replace(/\d{6,}/g, '[número]')
}

// Una entrada por línea, separada con tabuladores: fecha, nivel, dónde y qué pasó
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

// Los errores que se le muestran a la persona a propósito ("La cédula no existe") no son fallas:
// son new Error(...) simples o avisos de las funciones de la base (RAISE EXCEPTION, código P0001).
// Se anota lo demás: errores de programación (TypeError...), de la base o del disco.
export function esInesperado(err: unknown): boolean {
  if (!(err instanceof Error)) return true
  const codigo = (err as { code?: unknown }).code
  if (codigo === 'P0001') return false
  return err.constructor !== Error || codigo !== undefined
}
