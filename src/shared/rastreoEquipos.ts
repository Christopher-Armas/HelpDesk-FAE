import type { Equipo } from './tipos'

export interface PersonaRastreo {
  cedula: string
  nombre: string
  repartoId: number
  reparto: string
  directoriaId: number | null
  directoria: string | null
  seccionId: number | null
  seccion: string | null
  vigente: boolean
}
export interface PropuestaUbicacion {
  persona: PersonaRastreo
  equipos: Equipo[]
  directoriaId: number | null
  seccionId: number | null
  directoria: string | null
  seccion: string | null
  aplicable: boolean
  detalle: string
}
export interface PanelRastreo {
  equipos: Equipo[]
  personas: PersonaRastreo[]
  propuestas: PropuestaUbicacion[]
  permiteCambios: boolean
  versiones: Record<number, string>
}

export interface CompletarUbicacion {
  cedula: string
  repartoId: number
  directoriaId: number
  seccionId: number | null
  equipos: { id: number; version: string }[]
}
// Altas: directoria y seccion completadas desde los equipos de la persona
export interface UbicacionCompletada {
  directoriaId: number
  directoria: string | null
  seccionId: number | null
  seccion: string | null
  equipos: string[]
}
export interface ReemplazoEquipo {
  anteriorId: number
  nuevoId: number
  anteriorVersion: string
  nuevoVersion: string
  cedula: string
  motivo: string
}

// Una ubicacion solo se propone cuando todos los equipos activos de la persona coinciden.
export function proponerUbicaciones(
  equipos: Equipo[],
  personas: PersonaRastreo[]
): PropuestaUbicacion[] {
  return personas
    .map((persona) => {
      const asignados = equipos.filter(
        (e) => e.estado === 'ACTIVO' && e.responsableCedula === persona.cedula
      )
      const base = {
        persona,
        equipos: asignados,
        directoriaId: null,
        seccionId: null,
        directoria: null,
        seccion: null,
        aplicable: false
      }
      if (!persona.vigente)
        return { ...base, detalle: 'Personal no vigente: revisar devolución de equipos.' }
      if (!asignados.length) return { ...base, detalle: 'Sin equipo activo vinculado.' }
      if (asignados.some((e) => e.enReparacion))
        return { ...base, detalle: 'Hay equipos en reparación: comprobar ubicación.' }
      if (asignados.some((e) => e.repartoId !== persona.repartoId))
        return { ...base, detalle: 'El reparto de la persona y sus equipos no coincide.' }
      if (asignados.some((e) => !e.directoriaId))
        return { ...base, detalle: 'Falta la directoría de algún equipo.' }
      const directorias = new Set(asignados.map((e) => e.directoriaId))
      if (directorias.size !== 1)
        return { ...base, detalle: 'Sus equipos constan en distintas directorías.' }
      const primero = asignados[0]
      if (persona.directoriaId && persona.directoriaId !== primero.directoriaId)
        return { ...base, detalle: 'La directoría del personal difiere del inventario.' }
      const secciones = new Set(asignados.map((e) => e.seccionId))
      if (secciones.size !== 1)
        return {
          ...base,
          detalle: 'Sus equipos constan en distintas secciones o hay datos incompletos.'
        }
      if (persona.seccionId && persona.seccionId !== primero.seccionId)
        return { ...base, detalle: 'La sección del personal difiere del inventario.' }
      const falta = !persona.directoriaId || (!persona.seccionId && !!primero.seccionId)
      return {
        ...base,
        directoriaId: primero.directoriaId,
        seccionId: primero.seccionId,
        directoria: primero.directoria,
        seccion: primero.seccion,
        aplicable: falta,
        detalle: falta
          ? 'Completar datos vacíos del personal, previa confirmación de TICs.'
          : 'Ubicación coincidente.'
      }
    })
    .sort((a, b) => a.persona.nombre.localeCompare(b.persona.nombre, 'es'))
}
