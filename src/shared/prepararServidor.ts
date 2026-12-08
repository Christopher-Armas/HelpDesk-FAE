import type { randomInt } from 'crypto'

// Preparacion de una PC servidor nueva: lo que comparten la pantalla y el proceso principal. El
// trabajo lo hace db/servidor/preparar_servidor.ps1.

export const PASOS = [
  { clave: 'revisar', texto: 'Revisar esta PC' },
  { clave: 'postgres', texto: 'Instalar PostgreSQL (puede tardar varios minutos)' },
  { clave: 'base', texto: 'Crear la base del HelpDesk' },
  { clave: 'certificados', texto: 'Crear los certificados' },
  { clave: 'conexion', texto: 'Activar la conexión cifrada' },
  { clave: 'windows', texto: 'Permitir la red local y evitar que la PC se suspenda' },
  { clave: 'comprobar', texto: 'Comprobar la conexión' }
] as const

export interface EstadoPreparacion {
  // Se puede preparar desde cero (o seguir una preparacion que quedo a medias)
  disponible: boolean
  // Quedo a medias: PostgreSQL pudo instalarse ya
  aMedias: boolean
  // Nombre del instalador de PostgreSQL encontrado o elegido
  instalador: string | null
}

export interface AvancePreparacion {
  paso: string
  estado: 'haciendo' | 'listo' | 'error'
  codigo?: string
  detalle?: string
}

// Las claves que se muestran una vez, para la Hoja de claves
export interface ClavesServidor {
  postgres: string
  conexion: string
}

// Clave facil de copiar a mano: 5 grupos de 5, sin letras que se confunden (I, L, O, U, 0, 1)
const LETRAS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'
export function claveNueva(azar: typeof randomInt): string {
  const grupo = (): string =>
    Array.from({ length: 5 }, () => LETRAS[azar(0, LETRAS.length)]).join('')
  return Array.from({ length: 5 }, grupo).join('-')
}

// El avance lo escribe otro programa: puede leerse a medio escribir
export function leerAvance(texto: string): AvancePreparacion | null {
  try {
    const a = JSON.parse(texto.replace(/^\uFEFF/, '')) as AvancePreparacion
    return typeof a?.paso === 'string' && ['haciendo', 'listo', 'error'].includes(a.estado)
      ? a
      : null
  } catch {
    return null
  }
}

export const esInstaladorPostgres = (nombre: string): boolean =>
  /^postgresql-18[\w.-]*\.exe$/i.test(nombre)

// Agrega o cambia una clave de pgpass.conf sin tocar las demas lineas
export function conClavePgpass(
  actual: string,
  d: { host: string; puerto: number; usuario: string; clave: string }
): string {
  const escapar = (t: string): string => t.replace(/[\\:]/g, '\\$&')
  const inicio = `${escapar(d.host)}:${d.puerto}:*:${escapar(d.usuario)}:`
  const otras = actual.split(/\r?\n/).filter((l) => l && !l.startsWith(inicio))
  return [...otras, inicio + escapar(d.clave), ''].join('\r\n')
}

// Que paso y que hacer, en palabras simples
export function explicarFalla(codigo: string | undefined): string {
  switch (codigo) {
    case 'CANCELADO':
      return 'Windows no recibió el permiso de administrador. Vuelva a intentar y pulse "Sí" cuando Windows pregunte.'
    case 'SIN_PERMISO':
      return 'Hace falta una cuenta de administrador de Windows en esta PC.'
    case 'WINDOWS_VIEJO':
      return 'Este Windows es muy antiguo. Use Windows 10, 11 o Windows Server 2019 en adelante, de 64 bits y actualizado.'
    case 'ESPACIO':
      return 'Falta espacio en el disco de Windows. Deje libres al menos 5 GB y vuelva a intentar.'
    case 'YA_HAY_POSTGRES':
      return 'Esta PC ya tiene PostgreSQL. No se cambió nada, para no tocar una base con datos. Pida ayuda a quien la instaló.'
    case 'PUERTO_OCUPADO':
      return 'Otro programa de esta PC usa el puerto 5432, que necesita la base. No se cambió nada.'
    case 'FALTA_INSTALADOR':
      return 'No se encontró el instalador de PostgreSQL. Conecte la memoria con los instaladores o elija el archivo.'
    case 'INSTALADOR_NO_VALIDO':
      return 'Ese archivo no es el instalador oficial de PostgreSQL o está dañado. No se instaló.'
    case 'OTRA_VERSION':
      return 'Ese instalador es de otra versión. Se necesita PostgreSQL 18.'
    case 'ARCHIVOS':
      return 'Faltan archivos del programa. Vuelva a instalar el HelpDesk en esta PC.'
    case 'INSTALACION':
      return 'PostgreSQL no se pudo instalar. Reinicie la PC y vuelva a intentar: seguirá donde quedó.'
    case 'POSTGRES_NO_RESPONDE':
      return 'PostgreSQL está instalado, pero no responde. Reinicie la PC y vuelva a intentar: seguirá donde quedó.'
    default:
      return 'No se pudo terminar la preparación. Vuelva a intentar: seguirá donde quedó. Si se repite, avise a TICs.'
  }
}
