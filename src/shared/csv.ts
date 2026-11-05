// Lectura de un archivo CSV (Actualizar escalafón): el escalafón a veces llega como CSV y no como
// Excel, incluso con el nombre terminado en .xlsx. No toca la base.
// - Separador: coma o punto y coma (el Excel en español guarda los CSV con punto y coma). Se usa
//   el que más aparece en la primera línea, fuera de las comillas.
// - Comillas: un campo entre comillas puede tener comas, saltos de línea y comillas dobles ("").
// - Texto: UTF-8; si no lo es, el de Windows (windows-1252), para no perder tildes ni la Ñ.

// Convierte los bytes del archivo en texto, sin la marca BOM del inicio
export function textoDeCsv(bytes: Uint8Array): string {
  let texto: string
  try {
    texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    texto = new TextDecoder('windows-1252').decode(bytes)
  }
  return texto.replace(/^\uFEFF/, '')
}

// El separador que más aparece en la primera línea, sin contar lo que va entre comillas
export function separadorDe(texto: string): ',' | ';' {
  let comas = 0
  let puntoComa = 0
  let entreComillas = false
  for (const c of texto) {
    if (c === '"') entreComillas = !entreComillas
    else if (!entreComillas && (c === '\n' || c === '\r')) break
    else if (!entreComillas && c === ',') comas++
    else if (!entreComillas && c === ';') puntoComa++
  }
  return puntoComa > comas ? ';' : ','
}

// Las filas del CSV, cada una con el texto de sus columnas
export function leerCsv(texto: string): string[][] {
  const separador = separadorDe(texto)
  const filas: string[][] = []
  let fila: string[] = []
  let campo = ''
  let entreComillas = false

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (entreComillas) {
      if (c !== '"') campo += c
      else if (texto[i + 1] === '"') {
        campo += '"'
        i++
      } else entreComillas = false
    } else if (c === '"') entreComillas = true
    else if (c === separador) {
      fila.push(campo)
      campo = ''
    } else if (c === '\n' || c === '\r') {
      // \r\n cuenta como un solo salto de línea
      if (c === '\r' && texto[i + 1] === '\n') i++
      fila.push(campo)
      filas.push(fila)
      fila = []
      campo = ''
    } else campo += c
  }
  // La última fila, si el archivo no termina con salto de línea
  if (campo !== '' || fila.length > 0) {
    fila.push(campo)
    filas.push(fila)
  }
  return filas
}

// Un .xlsx es un ZIP por dentro: empieza con las letras PK. Si no, se lee como CSV.
export const esExcel = (bytes: Uint8Array): boolean => bytes[0] === 0x50 && bytes[1] === 0x4b
