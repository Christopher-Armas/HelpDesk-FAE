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

// Equipos con tarjeta grafica antigua (2026-12-03, pedido de Christopher: en la PC de la oficina,
// con Intel HD Graphics de 2012, el fundido del cambio de modo se veia a saltos y no fluido como en
// casa). En esos equipos el cambio es instantaneo. Se reconoce por la tarjeta (Intel HD sin numero
// o de la serie 2000 a 4600) o porque un cambio con fundido tardo mucho mas de lo previsto; lo
// segundo se recuerda en la PC.
const CLAVE_LENTO = 'temaSinFundido'

function tarjetaAntigua(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    const nombre = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    return (
      /Intel\(R\) HD Graphics(?! [5-9]\d\d)/.test(nombre) ||
      /SwiftShader|Basic Render/i.test(nombre)
    )
  } catch {
    return false
  }
}

let sinFundido: boolean | null = null

export function cambioSinFundido(): boolean {
  if (sinFundido === null) {
    let guardado = false
    try {
      guardado = localStorage.getItem(CLAVE_LENTO) === '1'
    } catch {
      // Sin almacenamiento: se decide solo por la tarjeta
    }
    sinFundido = guardado || tarjetaAntigua()
  }
  return sinFundido
}

// El fundido dura 0,32 s (main.css); si tardo mas de 0,8 s, el equipo no da abasto
export function anotarDuracionFundido(ms: number): void {
  if (ms <= 800) return
  sinFundido = true
  try {
    localStorage.setItem(CLAVE_LENTO, '1')
  } catch {
    // Sin almacenamiento: vale hasta cerrar el programa
  }
}
