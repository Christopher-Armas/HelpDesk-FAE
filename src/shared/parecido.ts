// Detecta nombres abreviados parecidos (directorías y secciones, migración 015), para avisar
// antes de crear uno que seguramente es el mismo mal escrito: VAMAS y BAMAS, DIJTIC y DIGTIC.

// Cómo "suena" un nombre: sin tildes y con las letras que se confunden al escribir unificadas
export function sonido(nombre: string): string {
  return (
    nombre
      .toUpperCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^A-ZÑ ]/g, '')
      .replace(/ /g, '')
      // Letras que suenan igual o casi igual
      .replace(/H/g, '')
      .replace(/V/g, 'B')
      .replace(/W/g, 'U')
      .replace(/LL/g, 'Y')
      .replace(/Z/g, 'S')
      .replace(/C([EI])/g, 'S$1')
      .replace(/G([EI])/g, 'J$1')
      .replace(/QU/g, 'K')
      .replace(/C/g, 'K')
      .replace(/Q/g, 'K')
      .replace(/X/g, 'KS')
      // Letras repetidas cuentan como una: AA → A
      .replace(/(.)\1+/g, '$1')
  )
}

// Cuántas letras hay que cambiar, quitar o poner para pasar de a a b (distancia de Levenshtein)
export function distancia(a: string, b: string): number {
  const fila = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let anterior = fila[0]
    fila[0] = i
    for (let j = 1; j <= b.length; j++) {
      const guardado = fila[j]
      fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, anterior + (a[i - 1] === b[j - 1] ? 0 : 1))
      anterior = guardado
    }
  }
  return fila[b.length]
}

// Los nombres de la lista que se parecen a "nombre": suenan igual, o difieren en una letra
// (dos si los nombres son largos). No incluye uno que sea exactamente igual.
export function parecidos<T extends { nombre: string }>(nombre: string, lista: T[]): T[] {
  const buscado = sonido(nombre)
  if (!buscado) return []
  return lista.filter((item) => {
    if (item.nombre === nombre.toUpperCase()) return false
    const otro = sonido(item.nombre)
    const permitido = Math.max(buscado.length, otro.length) >= 7 ? 2 : 1
    return otro === buscado || distancia(otro, buscado) <= permitido
  })
}
