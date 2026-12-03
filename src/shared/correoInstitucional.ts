// Correo institucional sugerido (2026-12-02, pedido de Christopher). De los correos ya registrados
// (231, todos @fae.mil.ec): casi siempre es la inicial del primer nombre + el primer apellido
// (74 %); si ese ya lo tiene otra persona, el primer nombre completo + el primer apellido. Los
// nombres del escalafon van "APELLIDO1 APELLIDO2 NOMBRE1 NOMBRE2". Es una sugerencia: la persona o
// TICs la corrigen si no es la suya.
export const DOMINIO_CORREO = 'fae.mil.ec'

const PARTICULAS = new Set(['DE', 'DEL', 'LA', 'LAS', 'LOS', 'Y', 'SAN', 'SANTA'])

const limpio = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')

// Separa los nombres del escalafon en apellidos y nombres; "DE LA TORRE" cuenta como un apellido
function partes(nombres: string): { ap1: string; ap2: string; n1: string; n2: string } | null {
  const palabras = nombres.trim().toUpperCase().split(/\s+/).filter(Boolean)
  const tomar = (): string => {
    const grupo: string[] = []
    while (palabras.length && PARTICULAS.has(palabras[0])) grupo.push(palabras.shift() as string)
    if (palabras.length) grupo.push(palabras.shift() as string)
    return limpio(grupo.join(''))
  }
  const ap1 = tomar()
  const ap2 = tomar()
  const n1 = tomar()
  const n2 = tomar()
  return ap1 && n1 ? { ap1, ap2, n1, n2 } : null
}

// Usuarios posibles en el orden en que se suelen asignar
export function candidatosCorreo(nombres: string): string[] {
  const p = partes(nombres)
  if (!p) return []
  const lista = [
    p.n1[0] + p.ap1,
    p.n1 + p.ap1,
    p.ap2 ? p.n1[0] + p.ap1 + p.ap2[0] : '',
    p.n2 ? p.n2[0] + p.ap1 : '',
    p.n2 ? p.n2 + p.ap1 : ''
  ]
  return [...new Set(lista.filter(Boolean))]
}

// Cuantas personas del escalafon comparten la inicial y el primer apellido: desde 3, el correo con el
// nombre completo es el mas probable (24 contra 17 en los registrados), porque el corto ya se uso
export const usuarioCorto = (nombres: string): string | null => candidatosCorreo(nombres)[0] ?? null

// Correos posibles, el mas probable primero, sin los que ya tiene otra persona.
// ocupados: usuarios (antes de la @) ya registrados; mismaInicial: personas con el mismo usuario corto
export function opcionesCorreo(
  nombres: string,
  ocupados: Iterable<string>,
  mismaInicial = 1
): string[] {
  const usados = new Set([...ocupados].map((u) => u.toLowerCase()))
  const lista = candidatosCorreo(nombres)
  if (mismaInicial >= 3 && lista.length > 1) [lista[0], lista[1]] = [lista[1], lista[0]]
  return lista.filter((u) => !usados.has(u)).map((u) => `${u}@${DOMINIO_CORREO}`)
}

export const sugerirCorreo = (
  nombres: string,
  ocupados: Iterable<string>,
  mismaInicial = 1
): string | null => opcionesCorreo(nombres, ocupados, mismaInicial)[0] ?? null
