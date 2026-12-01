import type { Equipo } from './tipos'

export interface ConsultaEquipoTicket {
  texto: string
  repartoId: number | null
  directoriaId: number | null
  seccionId: number | null
  pagina: number
}

export interface PaginaEquipoTicket {
  equipos: Equipo[]
  total: number
  pagina: number
  // Compatibles con las respuestas anteriores, que solo traian la pagina.
  ampliada?: boolean
  repartosEncontrados?: string[]
}
