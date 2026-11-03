// Texto del correo que el técnico envía desde su propio correo institucional con "Preparar correo"
// (migración 028, 2026-11-02): el ticket solucionado y la hoja de trabajo para firmar con FirmaEC.
// Es texto simple para que sirva en cualquier programa de correo y en el correo web (Carbonio).
export function correoHojaSolucionada(datos: {
  numero: string
  solicitante: string
  descripcion: string
  solucion: string | null
  archivo: string
}): { asunto: string; cuerpo: string } {
  return {
    asunto: `HelpDesk TIC - Ticket N.º ${datos.numero} solucionado: firme su hoja de trabajo`,
    cuerpo: [
      `Estimado/a ${datos.solicitante}:`,
      '',
      `Su ticket N.º ${datos.numero} fue solucionado.`,
      `Requerimiento: ${datos.descripcion}`,
      `Solución: ${datos.solucion ?? '-'}`,
      '',
      `Adjuntamos la hoja de trabajo (${datos.archivo}). Por favor:`,
      '1. Ábrala y fírmela con FirmaEC.',
      '2. Responda este correo adjuntando el PDF firmado.',
      '',
      'Si no tiene FirmaEC, puede firmarla a mano al retirar su equipo en TICs.',
      '',
      'Departamento TIC - Soporte DIRACE',
      'Mesa de ayuda - FAE'
    ].join('\n')
  }
}
