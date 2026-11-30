import { useEffect, useState } from 'react'

// Tickets por reparto en las pantallas (2026-11-30, pedido de Christopher): para no mezclar los de
// distintos repartos. Empieza con el reparto de esta PC (el elegido al entrar); se puede elegir otro
// o "todos", que los muestra agrupados por reparto. El reparto es el del N.o del ticket (sigla).
// Solo filtra la pantalla: el ambito por cuenta queda para la fase siguiente. El selector y el
// titulo de cada grupo estan en components/SelectorReparto.tsx.

export const TODOS = 'todos'

// El reparto que se esta viendo y el de esta PC
export function useRepartoVista(): {
  valor: string | null
  cambiar: (v: string) => void
  siglaPc: string | null
} {
  const [siglaPc, setSiglaPc] = useState<string | null>(null)
  const [valor, setValor] = useState<string | null>(null)
  useEffect(() => {
    let vigente = true
    Promise.all([window.api.repartoPc(), window.api.listarRepartos()])
      .then(([id, repartos]) => {
        if (!vigente) return
        const sigla = repartos.find((r) => r.id === id)?.nombre ?? null
        setSiglaPc(sigla)
        setValor((actual) => actual ?? sigla ?? TODOS)
      })
      .catch(() => vigente && setValor((actual) => actual ?? TODOS))
    return () => {
      vigente = false
    }
  }, [])
  return { valor, cambiar: setValor, siglaPc }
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
