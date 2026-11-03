// Correo de la persona (migración 027): la misma regla que la base (correo_formato), en minúsculas
// y sin espacios. Lo usan la pantalla de Altas y el proceso principal.
export const normalizarCorreo = (texto: string): string => texto.trim().toLowerCase()

export const correoValido = (texto: string): boolean =>
  /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalizarCorreo(texto))
