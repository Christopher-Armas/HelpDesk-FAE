import { createContext, useContext } from 'react'

// Modo claro u oscuro (2026-11-30, pedido de Christopher). Se recuerda en cada PC (localStorage) y
// se marca en <html data-tema="oscuro"> para los estilos propios (assets/oscuro.css).
export type Tema = 'claro' | 'oscuro'

const CLAVE = 'tema'

export function temaGuardado(): Tema {
  try {
    return localStorage.getItem(CLAVE) === 'oscuro' ? 'oscuro' : 'claro'
  } catch {
    return 'claro'
  }
}

export function aplicarTema(tema: Tema): void {
  document.documentElement.dataset.tema = tema
  try {
    localStorage.setItem(CLAVE, tema)
  } catch {
    // Sin almacenamiento: el tema vale solo hasta cerrar el programa
  }
}

export const ContextoTema = createContext<{ tema: Tema; cambiar: (t: Tema) => void }>({
  tema: 'claro',
  cambiar: () => undefined
})

export const useTema = (): { tema: Tema; cambiar: (t: Tema) => void } => useContext(ContextoTema)
