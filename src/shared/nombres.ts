// N.º del ticket como se muestra en todas partes (migración 034): "001/2027". El número empieza en
// 001 cada año; el id interno no se muestra.
export function numeroDelTicket(t: { numero: number; anio: number }): string {
  return `${String(t.numero).padStart(3, '0')}/${t.anio}`
}

// Nombre de archivo de la hoja de trabajo (pedido de Christopher, 2026-11-02): con el número, el año
// y el solicitante, para que no se confunda con otra al guardarla.
// Ej.: "Hoja de trabajo 013-2026 - CRNL PEREZ LOPEZ JUAN".
// Sin los caracteres que Windows no acepta en un nombre de archivo.
export function nombreHoja(t: { numero: number; anio: number; solicitante: string }): string {
  const persona = t.solicitante
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return `Hoja de trabajo ${String(t.numero).padStart(3, '0')}-${t.anio} - ${persona}`
}
