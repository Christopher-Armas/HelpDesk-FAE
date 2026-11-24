import type { Sesion } from './tipos'

export const PUERTO_INICIO = 5443
export const PUERTO_DESCUBRIMIENTO = 5444
export const GRUPO_DESCUBRIMIENTO = '239.192.77.77'
export const PROTOCOLO_INICIO = 'helpdesk-inicio-1'

export interface IngresoAutomatico {
  rol: Sesion['rol']
  usuario: string
  clave: string
}

export interface EstadoInicio {
  buscando: boolean
  disponible: boolean
  mensaje: string
}

export interface EstadoServidorAutomatico {
  activo: boolean
  mensaje: string
}

// Los anuncios no llevan cuentas, claves ni datos del personal.
export interface AnuncioInicio {
  protocolo: typeof PROTOCOLO_INICIO
  nonce: string
  puerto: number
}
