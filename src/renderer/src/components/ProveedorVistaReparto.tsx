import { useEffect, useMemo, useState } from 'react'
import type { RepartoTrabajo, Sesion } from '../../../shared/tipos'
import { ContextoVistaReparto, SIN_REPARTO, TODOS, type VistaReparto } from '../utils/repartoVista'

// Reparto de trabajo de la cuenta (071, 2026-12-03) para todas las pantallas de tickets
// (utils/repartoVista.ts). Se lee al entrar; App.tsx lo crea otra vez con cada sesion (key).
// - Tecnico: su reparto, sin poder cambiarlo; sin reparto, no ve tickets.
// - Administrador normal: abre en su reparto (o en todos si no tiene) y puede cambiar.
// - Maestro: abre en todos.
export default function ProveedorVistaReparto({
  sesion,
  children
}: {
  sesion: Sesion
  children: React.ReactNode
}): React.JSX.Element {
  const [reparto, setReparto] = useState<RepartoTrabajo | null | undefined>(undefined)
  const [elegido, setElegido] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    window.api
      .repartoTrabajo()
      .then((r) => vigente && setReparto(r))
      .catch(() => vigente && setReparto(null))
    return () => {
      vigente = false
    }
  }, [])

  const vista = useMemo<VistaReparto>(() => {
    const propio = reparto?.sigla ?? null
    if (sesion.rol === 'tecnico') {
      return {
        valor: propio ?? SIN_REPARTO,
        cambiar: () => undefined,
        propio,
        bloqueado: true
      }
    }
    const inicial = sesion.maestro || !propio ? TODOS : propio
    return { valor: elegido ?? inicial, cambiar: setElegido, propio, bloqueado: false }
  }, [reparto, elegido, sesion.rol, sesion.maestro])

  return <ContextoVistaReparto.Provider value={vista}>{children}</ContextoVistaReparto.Provider>
}
