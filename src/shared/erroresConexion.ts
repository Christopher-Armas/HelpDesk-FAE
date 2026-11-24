// Traducir las fallas de conexion antes de mostrarlas. No alterar los avisos de negocio.
export function mensajeErrorConexion(err: unknown): string | undefined {
  const codigo = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : ''
  const mensaje = err instanceof Error ? err.message : String(err)
  // La alternativa por texto cubre ventanas con un proceso principal anterior todavia abierto.
  if (/^(28P01|28000)$/.test(codigo) || /password.*(?:fail|fall)/i.test(mensaje)) {
    return 'No se pudo conectar con la información guardada. Cierre y vuelva a abrir HelpDesk. Si continúa, solicite ayuda a TICs.'
  }
  if (codigo === '42501') {
    return 'No se pudo acceder a esta información. Solicite ayuda a TICs.'
  }
  if (
    /^(ECONNREFUSED|ECONNRESET|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH|ENETDOWN|ENOTFOUND|EAI_AGAIN|EPIPE|57P01|57P02|08)/.test(
      codigo
    )
  ) {
    return 'Se perdió la conexión con el equipo principal. Espere un momento y vuelva a intentar.'
  }
  if (/^(53300|57P03)$/.test(codigo)) {
    return 'El equipo principal está ocupado. Espere un momento y vuelva a intentar.'
  }
  return undefined
}
