import { createContext, useContext } from 'react'
import type { Sesion } from '../../../shared/tipos'

// Quien entro a la app, para cualquier pantalla (por ejemplo, poner al tecnico solo al Tomar)
export const ContextoSesion = createContext<Sesion | null>(null)

export const useSesion = (): Sesion | null => useContext(ContextoSesion)
