import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import type { FirmasOrden } from '../../../shared/tipos'
import { validarCedula } from './cedula'

// Firmas de la hoja de trabajo antes de imprimir (2026-11-25, unido el 2026-11-27). Las usan
// Consulta y Modificacion. El supervisor y el jefe empiezan con los guardados en Firmas de la orden
// (059 y 060) y se pueden cambiar sobre la hoja solo para esa impresion; lo del tecnico sale de su
// ficha (056) o se escribe sobre la hoja.

export const FIRMAS_VACIAS: FirmasOrden = { supervisor: '', supervisorCi: '', jefe: '', jefeCi: '' }

// Las firmas de la hoja: empiezan vacias y se llenan con las guardadas en la base apenas llegan
export function useFirmasOrden(): [FirmasOrden, Dispatch<SetStateAction<FirmasOrden>>] {
  const [firmas, setFirmas] = useState<FirmasOrden>(FIRMAS_VACIAS)
  useEffect(() => {
    let vigente = true
    window.api
      .firmasOrden()
      .then((f) => vigente && setFirmas((actual) => ({ ...f, porTicket: actual.porTicket })))
      .catch(() => {
        // Sin las guardadas, se escriben sobre la hoja o se firma a mano
      })
    return () => {
      vigente = false
    }
  }, [])
  return [firmas, setFirmas]
}

// Se puede imprimir aunque falten firmas (salen con la linea para firmar a mano). Solo no, si hay
// una cedula escrita que no es valida (provincia y digito verificador, como en Altas).
export function firmasListas(f: FirmasOrden, camposTecnico: string[]): boolean {
  const bien = (c: string): boolean => !c.trim() || validarCedula(c.trim())
  return (
    bien(f.supervisorCi) &&
    bien(f.jefeCi) &&
    camposTecnico
      .filter((c) => c.startsWith('tecnicoCi-'))
      .every((c) => bien(f.porTicket?.[c] ?? ''))
  )
}
