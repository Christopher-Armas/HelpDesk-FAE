export interface BloqueoPc {
  motivo: string
  por: string
  en: string
}

export interface PcConectada {
  id: string
  nombre: string
  ip: string
  usuario: string
  rol: string
  version: string
  ultimoContacto: string
  conectada: boolean
  // Desde la 072
  esServidor: boolean
  // La app de esa PC obedece el cierre de sesion a distancia (las versiones anteriores no)
  admiteControl: boolean
  // Se pidio cerrar su sesion y todavia no responde
  cerrando: boolean
  bloqueo: BloqueoPc | null
}

export interface PanelConexiones {
  habilitado: boolean
  // La base ya tiene la 072: se puede bloquear y cerrar sesiones
  control: boolean
  // La base ya tiene la 073: se puede quitar de la lista una PC que ya no se usa
  eliminar: boolean
  servidor: string
  // Esta PC tiene la base: las demas PCs se conectan a ella por estas direcciones
  esServidor: boolean
  direccionesServidor: string[]
  // Identificador de esta instalacion para marcar su fila en la lista
  estaPc: string
  postgres: string
  consultadoEn: string
  pcs: PcConectada[]
}

// Por que se cerro la sesion sin que la persona lo pidiera
export type CierreRemoto = 'BLOQUEADA' | 'CERRAR'

export function compararVersiones(a: string, b: string): number {
  const partes = (v: string): number[] => v.split('.').map((n) => Number.parseInt(n, 10) || 0)
  const x = partes(a)
  const y = partes(b)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diferencia = (x[i] ?? 0) - (y[i] ?? 0)
    if (diferencia) return diferencia
  }
  return 0
}

// La version mas nueva que usa alguna PC de la lista: las demas estan por actualizar
export function versionMasNueva(pcs: Pick<PcConectada, 'version'>[]): string {
  return pcs.reduce((mayor, p) => (compararVersiones(p.version, mayor) > 0 ? p.version : mayor), '')
}
