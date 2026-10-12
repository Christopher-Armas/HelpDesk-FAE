// Quién inició sesión y su rol
export type Rol = 'usuario' | 'admin'

export interface Sesion {
  id: number
  nombre: string
  rol: Rol
}

let sesionActual: Sesion | null = null

export function iniciarSesion(sesion: Sesion): void {
  sesionActual = sesion
}

export function cerrarSesion(): void {
  sesionActual = null
}

export function obtenerSesion(): Sesion | null {
  return sesionActual
}
