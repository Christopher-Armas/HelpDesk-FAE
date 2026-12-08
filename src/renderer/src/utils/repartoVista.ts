import { createContext, useContext } from 'react'

// Tickets por reparto en las pantallas (2026-11-30, pedido de Christopher): para no mezclar los de
// distintos repartos. "Todos" los muestra agrupados, un bloque por reparto; tambien se puede elegir
// un reparto. El reparto es el del N.o del ticket (sigla), que sale del reparto de la persona.
// Desde el 2026-12-03 (074) cada cuenta trabaja en un reparto (App.tsx, ProveedorVistaReparto):
// - el tecnico solo ve el suyo y no puede cambiarlo (el proceso principal tambien lo limita);
// - el administrador normal abre en el suyo y puede ver todos;
// - el maestro abre en todos.
// La eleccion vale para toda la sesion y en todas las pantallas. El selector y el titulo de cada
// grupo estan en components/SelectorReparto.tsx.

export const TODOS = 'todos'
// El tecnico sin reparto de trabajo: no ve tickets hasta que el maestro se lo asigne
export const SIN_REPARTO = 'sin-reparto'

export interface VistaReparto {
  // El reparto que se esta viendo (sigla), TODOS o SIN_REPARTO
  valor: string
  cambiar: (v: string) => void
  // El reparto de trabajo de la cuenta (sigla), o null si no tiene
  propio: string | null
  // Tecnico: no puede cambiar de reparto
  bloqueado: boolean
}

export const ContextoVistaReparto = createContext<VistaReparto>({
  valor: TODOS,
  cambiar: () => undefined,
  propio: null,
  bloqueado: false
})

// La vista de la sesion, comun a todas las pantallas
export const useRepartoVista = (): VistaReparto => useContext(ContextoVistaReparto)

// Las siglas en orden, con el reparto propio primero
export function ordenarSiglas(siglas: string[], propio: string | null): string[] {
  return [...new Set(siglas)].sort((a, b) =>
    a === propio ? -1 : b === propio ? 1 : a.localeCompare(b)
  )
}

// Los tickets del reparto elegido (todos si es "todos" o todavia no se sabe)
export function filtrarReparto<T extends { sigla: string }>(lista: T[], valor: string | null): T[] {
  return !valor || valor === TODOS ? lista : lista.filter((t) => t.sigla === valor)
}

// Grupos para mostrar: uno por reparto si es "todos" (el propio primero); si no, uno solo sin
// titulo (sigla null)
export function gruposReparto<T extends { sigla: string }>(
  lista: T[],
  valor: string | null,
  propio: string | null = null
): { sigla: string | null; filas: T[] }[] {
  if (valor !== TODOS || lista.length === 0) return [{ sigla: null, filas: lista }]
  return ordenarSiglas(
    lista.map((t) => t.sigla),
    propio
  ).map((sigla) => ({ sigla, filas: lista.filter((t) => t.sigla === sigla) }))
}
