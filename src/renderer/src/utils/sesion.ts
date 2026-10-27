import { createContext, useContext } from 'react'
import type { Sesion } from '../../../shared/tipos'

// Quién entró a la app, para cualquier pantalla (por ejemplo, poner al técnico solo al Tomar)
export const ContextoSesion = createContext<Sesion | null>(null)

export const useSesion = (): Sesion | null => useContext(ContextoSesion)
