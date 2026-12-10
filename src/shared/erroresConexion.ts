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
  // Falta una funcion, tabla o columna: la app es mas nueva que la base (2026-12-10, le paso a Rosa con
  // proximo_informe_siglas). Se dice que falta actualizar la base, no el texto de PostgreSQL.
  if (
    /^(42883|42P01|42703)$/.test(codigo) ||
    /no existe la (función|relación|columna)|(function|relation|column) .* does not exist/i.test(
      mensaje
    )
  ) {
    return 'La base de datos no está al día con esta versión de HelpDesk: falta aplicar una actualización de la base. Solicite a TICs que la actualice; mientras tanto, esta opción no funciona.'
  }
  if (/^(53300|57P03)$/.test(codigo)) {
    return 'El equipo principal está ocupado. Espere un momento y vuelva a intentar.'
  }
  return undefined
}
