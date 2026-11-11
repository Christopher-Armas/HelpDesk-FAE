import { hostname } from 'os'
import { ticketPorId } from '../datos/consulta'
import {
  anotarTrabajo,
  cambiarEquipoEnTics,
  corregirTrabajo,
  ponerCategoria,
  reactivar
} from '../datos/modificacion'
import type { DatosEquipo, DatosReactivar, TicketConsulta } from '../../shared/tipos'
import { manejar } from '../ipcSeguro'
import { personaEquipo } from './personaEquipo'

// Los datos se vuelven a validar aquí: no se confía solo en la pantalla
function entero(valor: unknown, que: string): number {
  const n = Number(valor)
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Falta ${que}.`)
  return n
}

function texto(valor: unknown, que: string): string {
  const t = String(valor ?? '').trim()
  if (!t) throw new Error(`Escriba ${que}.`)
  return t
}

const opcional = (valor: unknown): string | null => String(valor ?? '').trim() || null

export function registrarIpcModificacion(): void {
  manejar('modificacion:orden', (_e, id: unknown): Promise<TicketConsulta | null> =>
    ticketPorId(entero(id, 'el número'))
  )

  manejar('modificacion:corregir', (_e, id: unknown, trabajo: unknown, categoriaId: unknown) =>
    corregirTrabajo(
      hostname(),
      entero(id, 'el ticket'),
      texto(trabajo, 'el trabajo realizado'),
      entero(categoriaId, 'la categoría')
    )
  )

  manejar('modificacion:categoria', (_e, id: unknown, categoriaId: unknown) =>
    ponerCategoria(hostname(), entero(id, 'el ticket'), entero(categoriaId, 'la categoría'))
  )

  // Trabajo realizado de un ticket abierto, antes de solucionarlo (vacío lo borra)
  manejar('modificacion:trabajo', (_e, id: unknown, trabajo: unknown) =>
    anotarTrabajo(hostname(), entero(id, 'el ticket'), String(trabajo ?? '').trim())
  )

  // Si dejó o no el equipo en TICs (039). equipo null: no lo dejó. Si lo dejó, quién lo deja (con
  // su cédula) y el modelo son obligatorios, como en Altas.
  manejar('modificacion:equipo', (_e, id: unknown, equipo: unknown) => {
    let datos: DatosEquipo | null = null
    if (equipo) {
      const e = equipo as Partial<DatosEquipo>
      const deja = personaEquipo(e.entregadoPor, e.entregadoCedula, 'quién deja el equipo')
      datos = {
        entregadoPor: deja.nombre,
        entregadoCedula: deja.cedula,
        modelo: texto(e.modelo, 'el modelo del equipo')
      }
    }
    return cambiarEquipoEnTics(hostname(), entero(id, 'el ticket'), datos)
  })

  manejar('modificacion:reactivar', (_e, id: unknown, datos: DatosReactivar) => {
    // Si el equipo ya salió de TICs, quién lo trae de nuevo con su cédula (014 y 025)
    const trae =
      datos?.entregadoPor == null
        ? null
        : personaEquipo(datos.entregadoPor, datos.entregadoCedula, 'quién trae el equipo')
    return reactivar(hostname(), entero(id, 'el ticket'), {
      motivo: texto(datos?.motivo, 'por qué se reactiva'),
      tecnicoId: datos?.tecnicoId == null ? null : entero(datos.tecnicoId, 'el técnico'),
      entregadoPor: trae?.nombre ?? null,
      entregadoCedula: trae?.cedula ?? null,
      modelo: opcional(datos?.modelo)
    })
  })
}
