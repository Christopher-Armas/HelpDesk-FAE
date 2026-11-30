// N.º del ticket como se muestra en todas partes (migracion 034): "001/2027". Desde la 063 cada
// reparto lleva su contador y el N.º va con sus siglas: "BAMAS-001/2027". El numero empieza en 001
// cada ano; el id interno no se muestra.
export function numeroDelTicket(t: {
  numero: number
  anio: number
  sigla?: string | null
}): string {
  const n = `${String(t.numero).padStart(3, '0')}/${t.anio}`
  return t.sigla ? `${t.sigla}-${n}` : n
}

// Nombre de archivo de la hoja de trabajo: con el numero, el ano
// y el solicitante, para que no se confunda con otra al guardarla.
// Ej.: "Hoja de trabajo 013-2026 - CRNL PEREZ LOPEZ JUAN".
// Sin los caracteres que Windows no acepta en un nombre de archivo.
export function nombreHoja(t: {
  numero: number
  anio: number
  solicitante: string
  sigla?: string | null
}): string {
  const persona = t.solicitante
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return `Hoja de trabajo ${numeroDelTicket(t).replace('/', '-')} - ${persona}`
}
