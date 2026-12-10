// La ultima migracion de la base que necesita esta version de la app (2026-12-10). Si la base del
// servidor no la tiene, la app avisa al entrar que falta actualizarla, en vez de fallar a la mitad de
// una pantalla. Con cada migracion nueva que use el codigo se cambian los dos datos
// (DESARROLADORES/migraciones/LEEME.md): su numero y una funcion que esa migracion crea. Se revisa la
// funcion porque cualquier usuario puede ver si existe, aunque la base sea vieja y no tenga permisos
// nuevos.
export const MIGRACION_NECESARIA = {
  numero: 85,
  funcion: 'aplicar_inventario(integer,boolean,jsonb)'
}

// Lo que la pantalla necesita saber de la base
export interface EstadoBase {
  alDia: boolean
  necesita: number
  // La ultima migracion aplicada en la base, si se puede leer; null si no
  ultima: number | null
}
