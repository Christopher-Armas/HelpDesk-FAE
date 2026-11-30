import { useState } from 'react'

// Tickets por reparto en las pantallas (2026-11-30, pedido de Christopher): para no mezclar los de
// distintos repartos. Empieza en "todos" (agrupados por reparto) o en el ultimo elegido en esta PC;
// se puede elegir un reparto. El reparto es el del N.o del ticket (sigla), que sale del reparto de
// la persona. Solo filtra la pantalla: el ambito por cuenta queda para la fase siguiente. El
// selector y el titulo de cada grupo estan en components/SelectorReparto.tsx.

export const TODOS = 'todos'
const GUARDADO = 'repartoVista'

// El reparto que se esta viendo; se recuerda en esta PC
export function useRepartoVista(): { valor: string; cambiar: (v: string) => void } {
  const [valor, setValor] = useState<string>(() => {
    try {
      return localStorage.getItem(GUARDADO) || TODOS
    } catch {
      return TODOS
    }
  })
  const cambiar = (v: string): void => {
    setValor(v)
    try {
      localStorage.setItem(GUARDADO, v)
    } catch {
      // Si no se puede guardar, solo no se recuerda
    }
  }
  return { valor, cambiar }
}

// Los tickets del reparto elegido (todos si es "todos" o todavia no se sabe)
export function filtrarReparto<T extends { sigla: string }>(lista: T[], valor: string | null): T[] {
  return !valor || valor === TODOS ? lista : lista.filter((t) => t.sigla === valor)
}

// Grupos para mostrar: uno por reparto si es "todos"; si no, uno solo sin titulo (sigla null)
export function gruposReparto<T extends { sigla: string }>(
  lista: T[],
  valor: string | null
): { sigla: string | null; filas: T[] }[] {
  if (valor !== TODOS || lista.length === 0) return [{ sigla: null, filas: lista }]
  return [...new Set(lista.map((t) => t.sigla))]
    .sort()
    .map((sigla) => ({ sigla, filas: lista.filter((t) => t.sigla === sigla) }))
}
