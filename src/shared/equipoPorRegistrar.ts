// Equipo que no esta en el inventario (2026-12-02, pedido de Christopher): desde el portal, la
// persona lo describe y la orden llega con esta primera linea en la descripcion. TICs lo registra
// en el inventario al atenderla; la persona no modifica el inventario.
export const PREFIJO_EQUIPO_NUEVO = 'Equipo por registrar: '

export const descripcionConEquipoNuevo = (equipo: string, descripcion: string): string =>
  `${PREFIJO_EQUIPO_NUEVO}${equipo.trim()}\n${descripcion.trim()}`

// Lo que escribio la persona sobre el equipo, o null si la orden no lo trae
export const equipoPorRegistrar = (descripcion: string | null | undefined): string | null =>
  descripcion?.startsWith(PREFIJO_EQUIPO_NUEVO)
    ? descripcion.slice(PREFIJO_EQUIPO_NUEVO.length).split('\n')[0].trim() || null
    : null
