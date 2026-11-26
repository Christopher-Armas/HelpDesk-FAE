import type { FirmasOrden } from '../../../shared/tipos'
import { validarCedula } from './cedula'

// Firmas de la hoja de trabajo que se escriben antes de imprimir (2026-11-25). Las usan Consulta y
// Modificacion.

// Los nombres y cedulas del supervisor y del jefe que se usaron la ultima vez en esta PC (no van a
// la base)
export function leerFirmas(): FirmasOrden {
  const vacias = { supervisor: '', supervisorCi: '', jefe: '', jefeCi: '' }
  try {
    return {
      ...vacias,
      ...(JSON.parse(localStorage.getItem('firmasOrden') ?? '{}') as Partial<FirmasOrden>),
      porTicket: {}
    }
  } catch {
    return vacias
  }
}

// Se recuerdan para la proxima vez los del supervisor y el jefe; lo de cada ticket (tecnico y lo
// que se lleno solo para imprimir) no
export function recordarFirmas(f: FirmasOrden): void {
  try {
    localStorage.setItem('firmasOrden', JSON.stringify({ ...f, porTicket: undefined }))
  } catch {
    // Si no se puede guardar, solo no se recuerda
  }
}

// Listas para imprimir: nombre y cedula valida (provincia y digito verificador, como en Altas) del
// supervisor y del jefe, y los datos del tecnico que pida la hoja (camposTecnico)
export function firmasListas(f: FirmasOrden, camposTecnico: string[]): boolean {
  return (
    Boolean(f.supervisor.trim() && f.jefe.trim()) &&
    validarCedula(f.supervisorCi) &&
    validarCedula(f.jefeCi) &&
    camposTecnico.every((c) => {
      const v = f.porTicket?.[c] ?? ''
      return c.startsWith('tecnicoCi-') ? validarCedula(v) : v.trim() !== ''
    })
  )
}
