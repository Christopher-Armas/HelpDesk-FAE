// Versiones del programa para el actualizador (2026-11-19, migracion 047)

export interface VersionPublicada {
  version: string
  obligatoria: boolean
  notas: string
  megas: number
  subidaPor: string
  subidaEn: string
}

// Lo que ve cada PC: la version nueva que le toca instalar, si hay
export interface ActualizacionDisponible extends VersionPublicada {
  actual: string
}

// Para la pagina Actualizaciones del programa (administrador)
export interface EstadoActualizaciones {
  actual: string
  instalado: boolean
  // El programa trae la clave publica de TICs
  claveFirma: boolean
  // La clave privada de TICs esta guardada (cifrada) en esta PC: se puede publicar sin frase
  claveGuardada: boolean
  // La frase del .pem esta guardada en esta PC: el administrador la puede ver
  fraseGuardada: boolean
  // Huella corta de la clave publica vigente (cambia al cambiar la clave de firma)
  huellaClave: string
  publicadas: VersionPublicada[]
}

// El instalador y la clave los recuerda el proceso principal (los elegidos en las ventanas de
// Windows): la pantalla solo manda lo que se escribe
export interface DatosPublicarVersion {
  obligatoria: boolean
  notas: string
}

export interface ProgresoActualizacion {
  etapa: 'bajando' | 'revisando' | 'instalando' | 'subiendo'
  porcentaje: number
}

const partes = (v: string): number[] => v.split('.').map((n) => Number.parseInt(n, 10) || 0)

// Negativo si a es mas vieja que b, 0 si son iguales, positivo si a es mas nueva. Numero por numero:
// 1.10.0 es mas nueva que 1.9.0 (comparando como texto saldria al reves).
export function compararVersiones(a: string, b: string): number {
  const [x, y] = [partes(a), partes(b)]
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}

// La version que dice el nombre del instalador que arma electron-builder:
// helpdesk-ti-1.2.3-setup.exe da 1.2.3. null si el archivo no es un instalador del HelpDesk.
export function versionDeInstalador(nombreArchivo: string): string | null {
  const m = /^helpdesk-ti-(\d{1,4}\.\d{1,4}\.\d{1,4})-setup\.exe$/i.exec(nombreArchivo.trim())
  return m ? m[1] : null
}

// Lo que firma TICs y revisa cada PC antes de instalar: el programa, la version y la huella del
// instalador. Con la version dentro, no se puede hacer pasar un instalador viejo por uno nuevo.
export const textoFirmado = (version: string, sha256: string): string =>
  `helpdesk-ti|${version}|${sha256.toLowerCase()}`
