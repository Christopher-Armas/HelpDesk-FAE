import type { Equipo } from './tipos'
import type { SituacionEquipo } from './tipos'

export type CampoComponente = 'familia' | 'generacion' | 'ram' | 'disco' | 'capacidad' | 'sistema'
export interface FiltroComponente {
  campo: CampoComponente
  valor: string
}
export interface ConsultaParque {
  texto: string
  situacion: SituacionEquipo | null
  // null: todos los repartos
  repartoId: number | null
  componente: FiltroComponente | null
  pagina: number
}
export interface ResumenComponentes {
  campo: CampoComponente
  filas: { nombre: string; cantidad: number }[]
}
export interface PaginaParque {
  equipos: Equipo[]
  grupos: ResumenComponentes[]
  totalConsulta: number
  totalFiltrados: number
  pagina: number
}
export const CAMPOS_COMPONENTE: CampoComponente[] = [
  'familia',
  'generacion',
  'ram',
  'disco',
  'capacidad',
  'sistema'
]
export const TITULOS_COMPONENTE: Record<CampoComponente, string> = {
  familia: 'Familia del procesador',
  generacion: 'Generación Intel Core estimada',
  ram: 'Memoria RAM reportada',
  disco: 'Tipo de almacenamiento',
  capacidad: 'Capacidad de almacenamiento',
  sistema: 'Sistema operativo'
}
const SIN_DATO = 'Sin información'
const texto = (v: string | null): string =>
  (v ?? '')
    .toUpperCase()
    .replace(/[®™()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

function familia(v: string): string {
  if (!v) return SIN_DATO
  const core = v.match(/\bI([3579])(?=[\s\d-]|$)/)
  if (core) return `Intel Core i${core[1]}`
  const ultra = v.match(/CORE\s+ULTRA\s+([579])\b/)
  if (ultra) return `Intel Core Ultra ${ultra[1]}`
  const ryzen = v.match(/RYZEN\s*([3579])(?=\s|\d{4}|$)/)
  if (ryzen) return `AMD Ryzen ${ryzen[1]}`
  if (/CORE\s*2[\s-]*DUO/.test(v)) return 'Intel Core 2 Duo'
  if (/CORE\s*2[\s-]*QUAD/.test(v)) return 'Intel Core 2 Quad'
  if (/CELERON/.test(v)) return 'Intel Celeron'
  if (/PENTIUM/.test(v)) return 'Intel Pentium'
  if (/XEON/.test(v)) return 'Intel Xeon'
  if (/ATHLON/.test(v)) return 'AMD Athlon'
  if (/\bAMD\b/.test(v)) return 'Otros AMD'
  return 'Otros / revisar dato'
}
function generacion(v: string): string {
  if (!v) return SIN_DATO
  if (!/\bI[3579](?=[\s\d-]|$)/.test(v)) return 'No identificada / no aplica'
  const declarada = v.match(
    /\b(\d{1,2})\s*(?:TH|ST|ND|RD|RA|DA|TA|VA|MA|A|O|[.°ªº])?\s*(?:GEN|GENERACI[OÓ]N)\b/
  )
  const modelo = v.match(/\bI[3579]\s*-?\s*(\d{3,5})(?:[A-Z]{1,3}\d?)?\b/)
  let estimada: number | null = null
  if (modelo) {
    const codigo = modelo[1]
    if (codigo.length === 3) estimada = 1
    else if (/^(10|11|12|13|14)/.test(codigo)) estimada = Number(codigo.slice(0, 2))
    else if (codigo.length === 4 && /^[2-9]/.test(codigo)) estimada = Number(codigo[0])
  }
  const explicita = declarada ? Number(declarada[1]) : null
  if (explicita && estimada && explicita !== estimada) return 'Revisar: generación contradictoria'
  const valor = explicita ?? estimada
  return valor && valor >= 1 && valor <= 14 ? `${valor}.ª generación` : 'Generación sin identificar'
}
function capacidades(v: string): number[] {
  return [...v.matchAll(/(\d+(?:[.,]\d+)?)\s*(TB|GB|MB)\b/g)].map(
    (m) => Number(m[1].replace(',', '.')) * (m[2] === 'TB' ? 1024 : m[2] === 'MB' ? 1 / 1024 : 1)
  )
}
export function componenteDe(
  e: Pick<Equipo, 'procesador' | 'memoria' | 'almacenamiento' | 'sistema'>,
  campo: CampoComponente
): string {
  const cpu = texto(e.procesador),
    ram = texto(e.memoria),
    disco = texto(e.almacenamiento)
  switch (campo) {
    case 'familia':
      return familia(cpu)
    case 'generacion':
      return generacion(cpu)
    case 'ram': {
      if (!ram) return SIN_DATO
      const valores = capacidades(ram)
      return valores.length === 1 && valores[0] > 0
        ? `${Number(valores[0].toFixed(3)).toLocaleString('es-EC')} GB`
        : 'Revisar capacidad RAM'
    }
    case 'disco': {
      if (!disco) return SIN_DATO
      const ssd = /SSD|NVME|M\.2/.test(disco),
        hdd = /HDD|MEC[AÁ]NICO/.test(disco)
      if (ssd && hdd) return 'SSD y HDD'
      if (ssd) return 'SSD / NVMe'
      if (hdd) return 'HDD'
      return 'Tipo sin especificar'
    }
    case 'capacidad': {
      if (!disco) return SIN_DATO
      const valores = capacidades(disco)
      if (valores.length > 1) return 'Varias capacidades registradas'
      const gb = valores[0]
      if (!gb || gb <= 0) return 'Capacidad sin especificar'
      if (gb <= 128) return 'Hasta 128 GB'
      if (gb <= 256) return 'Más de 128 hasta 256 GB'
      if (gb <= 512) return 'Más de 256 hasta 512 GB'
      if (gb <= 1024) return 'Más de 512 GB hasta 1 TB'
      return 'Más de 1 TB'
    }
    case 'sistema': {
      const so = texto(e.sistema)
      if (!so) return SIN_DATO
      const windows = so.match(/\bWIN(?:DOWS)?\s*(11|10|8[.,]1|8|7|XP|VISTA)(?=\D|$)/)
      if (windows) return `Windows ${windows[1].replace(',', '.')}`
      if (/UBUNTU/.test(so)) return 'Ubuntu'
      if (/DEBIAN/.test(so)) return 'Debian'
      if (/LINUX/.test(so)) return 'Otros Linux'
      if (/MAC\s*OS|MACOS/.test(so)) return 'macOS'
      return 'Otros / revisar dato'
    }
  }
}
export function agruparComponentes(
  equipos: Equipo[],
  campo: CampoComponente
): { nombre: string; cantidad: number }[] {
  const grupos = new Map<string, number>()
  for (const equipo of equipos) {
    const nombre = componenteDe(equipo, campo)
    grupos.set(nombre, (grupos.get(nombre) ?? 0) + 1)
  }
  return [...grupos]
    .map(([nombre, cantidad]) => ({ nombre, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre, 'es'))
}
