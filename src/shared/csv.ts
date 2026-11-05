// Lectura de un CSV para "Actualizar escalafón" (2026-11-05). A prueba de los CSV que salen de
// Excel y de otros programas:
// - Codificación: UTF-8 (con o sin BOM), UTF-16 (el "Texto Unicode" de Excel) o ANSI de Windows
//   (Windows-1252, el "CSV (delimitado por comas)" de Excel en español). Así las tildes y la Ñ
//   salen bien en cualquiera.
// - Separador: punto y coma (Excel en español), coma o tabulador; se detecta solo.
// - Comillas: un campo entre comillas puede tener el separador, saltos de línea o comillas dobles
//   ("" es una comilla).
// - Fin de línea de Windows (CRLF), de Linux (LF) o de Mac antiguo (CR).

// Pasa los bytes del archivo a texto con la codificación que corresponda
export function decodificarCsv(bytes: Uint8Array): string {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder('utf-8').decode(bytes.subarray(3))
  }
  if (bytes[0] === 0xff && bytes[1] === 0xfe)
    return new TextDecoder('utf-16le').decode(bytes.subarray(2))
  if (bytes[0] === 0xfe && bytes[1] === 0xff)
    return new TextDecoder('utf-16be').decode(bytes.subarray(2))
  try {
    // Sin BOM: si es UTF-8 válido, es UTF-8
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    // Si no, es el ANSI de Windows que usa Excel
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

const SEPARADORES = [';', ',', '\t'] as const

// Cuántas veces aparece cada separador fuera de comillas en las primeras líneas con datos.
// Gana el que más aparece; si empatan, el punto y coma (Excel en español).
export function detectarSeparador(texto: string): string {
  const cuenta = new Map<string, number>(SEPARADORES.map((s) => [s, 0]))
  let entreComillas = false
  let lineas = 0
  for (const c of texto.slice(0, 20000)) {
    if (c === '"') entreComillas = !entreComillas
    else if (!entreComillas && (c === '\n' || c === '\r')) {
      if (++lineas >= 30) break
    } else if (!entreComillas && cuenta.has(c)) cuenta.set(c, (cuenta.get(c) ?? 0) + 1)
  }
  let mejor: string = ';'
  for (const s of SEPARADORES) if ((cuenta.get(s) ?? 0) > (cuenta.get(mejor) ?? 0)) mejor = s
  return mejor
}

// Separa el texto en filas y celdas
export function leerCsv(texto: string, separador = detectarSeparador(texto)): string[][] {
  const filas: string[][] = []
  let fila: string[] = []
  let celda = ''
  let entreComillas = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (entreComillas) {
      if (c === '"' && texto[i + 1] === '"') {
        celda += '"'
        i++
      } else if (c === '"') entreComillas = false
      else celda += c
    } else if (c === '"') entreComillas = true
    else if (c === separador) {
      fila.push(celda)
      celda = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      fila.push(celda)
      filas.push(fila)
      fila = []
      celda = ''
    } else celda += c
  }
  // La última fila, si el archivo no termina en salto de línea
  if (celda !== '' || fila.length > 0) {
    fila.push(celda)
    filas.push(fila)
  }
  return filas
}
