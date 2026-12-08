import type { Sesion } from '../shared/tipos'

const publicos = new Set([
  'sesion:obtener',
  'sesion:tecnico',
  'sesion:estado-tecnico',
  'sesion:crear-clave-tecnico',
  'sesion:admin',
  'sesion:usuario',
  'sesion:recuperar',
  'tecnicos:listar',
  'conexion:estado',
  'configuracion:estado',
  'inicio:estado',
  'inicio:entrar',
  'inicio:tecnicos',
  'configuracion:probar',
  'configuracion:guardar',
  'preparacion:estado',
  'preparacion:avance',
  'preparacion:elegir',
  'preparacion:preparar',
  'preparacion:abrir',
  'preparacion:copia',
  'restaurar:disponible',
  'restaurar:abrir',
  'imagen:obtener',
  'ventana:maximizada'
])
const paraUsuario = new Set([
  'imagen:obtener',
  'sesion:obtener',
  'sesion:cerrar',
  'sesion:cambiar-clave',
  'conexion:estado',
  'configuracion:estado',
  'orden:logos',
  'solicitudes:datos',
  'solicitudes:resumen',
  'solicitudes:catalogos',
  'solicitudes:agregar-ubicacion',
  'solicitudes:opciones-correo',
  'solicitudes:actualizar-datos',
  'solicitudes:registrar',
  'solicitudes:imprimir',
  'solicitudes:abrir',
  'ventana:maximizada'
])

export function revisarPermisoIpc(canal: string, sesion: Sesion | null): void {
  if (!sesion && !publicos.has(canal)) {
    throw new Error('Entre a la app antes de hacer esta acción.')
  }
  if (sesion?.rol === 'usuario' && !paraUsuario.has(canal)) {
    throw new Error('Su acceso solo permite generar sus órdenes de trabajo.')
  }
  if (
    sesion?.rol === 'usuario' &&
    sesion.claveTemporal &&
    ['solicitudes:registrar', 'solicitudes:imprimir'].includes(canal)
  ) {
    throw new Error('Cambie su clave temporal antes de generar órdenes.')
  }
}
