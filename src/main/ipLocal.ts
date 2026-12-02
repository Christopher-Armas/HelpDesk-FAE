import { networkInterfaces } from 'os'

// IP de esta PC en la red (066): la primera IPv4 que no es la interna (127.0.0.1). Sirve para el
// registro de actividad y de ingresos. null si la PC no tiene red.
export function ipLocal(): string | null {
  for (const lista of Object.values(networkInterfaces())) {
    for (const red of lista ?? []) {
      if (red.family === 'IPv4' && !red.internal) return red.address
    }
  }
  return null
}
