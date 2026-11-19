// Buscar la PC servidor en la red (2026-11-19, pedido de Christopher: quienes usan el HelpDesk no
// saben de redes ni de IPs; idea tomada de otro programa que busca su servidor solo). Aquí lo que
// no depende de Electron: qué direcciones revisar.

export interface RedLocal {
  address: string
  netmask: string
  family: string
  internal: boolean
}

const aNumero = (ip: string): number =>
  ip.split('.').reduce((n, parte) => n * 256 + Number(parte), 0) >>> 0
const aTexto = (n: number): string => [24, 16, 8, 0].map((d) => (n >>> d) & 255).join('.')

// Las direcciones de la red de cada tarjeta de red de esta PC (IPv4, no internas). Se revisa como
// máximo la red de 254 PCs donde está esta (aunque la máscara sea más grande, como 255.255.0.0):
// así la búsqueda tarda segundos y no recorre miles de direcciones. Primero las que se indiquen
// (la IP guardada antes), después las demás en orden; sin la propia PC ni repetidas.
export function direccionesARevisar(redes: RedLocal[], primero: string[] = []): string[] {
  const propias = new Set(redes.map((r) => r.address))
  const lista: string[] = []
  const agregar = (ip: string): void => {
    if (!propias.has(ip) && !lista.includes(ip)) lista.push(ip)
  }
  for (const ip of primero) if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) agregar(ip)
  for (const r of redes) {
    if (r.family !== 'IPv4' || r.internal || r.address.startsWith('169.254.')) continue
    const mascara = Math.max(aNumero(r.netmask), aNumero('255.255.255.0'))
    const red = (aNumero(r.address) & mascara) >>> 0
    const total = (~mascara >>> 0) - 1
    for (let i = 1; i <= total; i++) agregar(aTexto((red + i) >>> 0))
  }
  return lista
}
