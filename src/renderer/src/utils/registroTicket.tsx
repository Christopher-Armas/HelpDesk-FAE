import type { ReactNode } from 'react'
import type { ModalFuncProps } from 'antd'
import type { Equipo, Seccion } from '../../../shared/tipos'
import { ubicacionDeEquipo } from '../../../shared/inventario'

// Funciones comunes del registro de un ticket (Altas y portal); los componentes estan en
// components/RegistroTicket.tsx

// El codigo TIC identifica al equipo junto a su descripcion y ubicacion
export const etiquetaDeEquipo = (e: Equipo, conResponsable = false): string =>
  [
    e.codigoTic,
    [e.marca, e.modelo].filter(Boolean).join(' '),
    ubicacionDeEquipo(e),
    conResponsable ? (e.responsable ?? e.responsableTexto) : null
  ]
    .filter(Boolean)
    .join(' · ')

export type TipoUbicacion = 'directoria' | 'seccion' | 'subseccion'
export type Ubicacion = {
  directoriaId: number | null
  seccionId: number | null
  subseccionId: number | null
}

// Lo que falta de la ubicacion: la seccion solo si su directoria tiene secciones
export function ubicacionFaltante(u: Ubicacion, secciones: Seccion[]): string[] {
  const falta: string[] = []
  if (u.directoriaId === null) falta.push('Directoría')
  if (
    u.seccionId === null &&
    (u.directoriaId === null || secciones.some((x) => x.directoriaId === u.directoriaId))
  )
    falta.push('Sección')
  return falta
}

type ConConfirmar = { confirm: (config: ModalFuncProps) => unknown }

// Al pulsar "Generar ticket": si falta la ubicacion, "Faltan datos" (generar igual o completar);
// si no, "¿Está seguro de generar el ticket?". detalle: el texto de la confirmacion normal.
export function confirmarGenerar(
  modal: ConConfirmar,
  {
    faltantes,
    detalle,
    alGenerar,
    alCompletar
  }: {
    faltantes: string[]
    detalle: ReactNode
    alGenerar: () => void | Promise<void>
    alCompletar: () => void
  }
): void {
  if (faltantes.length > 0) {
    modal.confirm({
      title: 'Faltan datos',
      content: (
        <>
          <p>
            No se ha llenado: <b>{faltantes.join(' y ')}</b>. Con estos datos TICs ubica más rápido
            dónde atender.
          </p>
          <p>
            <b>¿Está seguro de generar el ticket sin estos datos?</b>
          </p>
        </>
      ),
      okText: 'Generar sin estos datos',
      cancelText: 'Completar los datos',
      onOk: alGenerar,
      onCancel: alCompletar
    })
    return
  }
  modal.confirm({
    title: 'Generar ticket',
    content: (
      <>
        <p>{detalle}</p>
        <p>
          <b>¿Está seguro de generar el ticket?</b>
        </p>
      </>
    ),
    okText: 'Sí, generar',
    cancelText: 'Revisar los datos',
    onOk: alGenerar
  })
}
