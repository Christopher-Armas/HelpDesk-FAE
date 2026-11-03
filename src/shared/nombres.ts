// Nombre de archivo de la hoja de trabajo (pedido de Christopher, 2026-11-02): con el número, el año
// y el solicitante, para que no se confunda con otra al guardarla, enviarla o recibirla firmada.
// Ej.: "Hoja de trabajo 013-2026 - CRNL PEREZ LOPEZ JUAN" y, la devuelta, "... - FIRMADA".
// Sin los caracteres que Windows no acepta en un nombre de archivo.
export function nombreHoja(
  id: number,
  creadoEn: string,
  solicitante: string,
  firmada = false
): string {
  const año = new Date(creadoEn).getFullYear()
  const persona = solicitante
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return `Hoja de trabajo ${String(id).padStart(3, '0')}-${año} - ${persona}${firmada ? ' - FIRMADA' : ''}`
}
