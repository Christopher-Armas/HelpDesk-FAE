// Equipo que no esta en el inventario (2026-12-02, pedido de Christopher): desde el portal, la
// persona lo describe y la orden llega con esta primera linea en la descripcion. TICs lo registra
// en el inventario al atenderla; la persona no modifica el inventario.
export const PREFIJO_EQUIPO_NUEVO = 'Equipo por registrar: '

export const descripcionConEquipoNuevo = (equipo: string, descripcion: string): string =>
  `${PREFIJO_EQUIPO_NUEVO}${equipo.trim()}\n${descripcion.trim()}`

// Equipo que esta en el inventario a nombre de otra persona (2026-12-03): desde el portal se pide
// que TICs lo pase a su nombre; la persona tampoco cambia el inventario.
export const PREFIJO_EQUIPO_ASIGNAR = 'Equipo por asignar: '

export const descripcionConEquipoAsignar = (equipo: string, descripcion: string): string =>
  `${PREFIJO_EQUIPO_ASIGNAR}${equipo.trim()}\n${descripcion.trim()}`

const primeraLinea = (descripcion: string | null | undefined, prefijo: string): string | null =>
  descripcion?.startsWith(prefijo)
    ? descripcion.slice(prefijo.length).split('\n')[0].trim() || null
    : null

// Lo que escribio la persona sobre el equipo, o null si la orden no lo trae
export const equipoPorRegistrar = (descripcion: string | null | undefined): string | null =>
  primeraLinea(descripcion, PREFIJO_EQUIPO_NUEVO)

export const equipoPorAsignar = (descripcion: string | null | undefined): string | null =>
  primeraLinea(descripcion, PREFIJO_EQUIPO_ASIGNAR)
