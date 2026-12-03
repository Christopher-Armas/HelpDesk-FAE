// Borrador de lo que el tecnico llena en Atencion tecnica (2026-12-02, pedido de Christopher): si
// sale del ticket sin solucionarlo (va a revisar el equipo y vuelve), lo escrito y lo elegido sigue
// ahi. Se guarda en esta PC por ticket y se borra al solucionarlo o cuando el ticket ya no esta abierto.
export interface BorradorAtencion {
  tecnicoId?: number
  categoriaId?: number
  solucion?: string
}

const clave = (id: number): string => `helpdesk-borrador-atencion-${id}`

export function leerBorrador(id: number): BorradorAtencion {
  try {
    const texto = localStorage.getItem(clave(id))
    return texto ? (JSON.parse(texto) as BorradorAtencion) : {}
  } catch {
    return {}
  }
}

export function guardarBorrador(id: number, borrador: BorradorAtencion): void {
  try {
    if (!borrador.tecnicoId && !borrador.categoriaId && !borrador.solucion?.trim())
      localStorage.removeItem(clave(id))
    else localStorage.setItem(clave(id), JSON.stringify(borrador))
  } catch {
    // Sin espacio o sin almacenamiento: solo se pierde el borrador
  }
}

export function borrarBorrador(id: number): void {
  try {
    localStorage.removeItem(clave(id))
  } catch {
    // nada que hacer
  }
}
