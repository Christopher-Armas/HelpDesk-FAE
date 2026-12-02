import { hostname } from 'os'
import { ticketPorId } from '../datos/consulta'
import { corregirTrabajo, guardarAbierto, ponerCategoria, reactivar } from '../datos/modificacion'
import type {
  CambiosAbierto,
  DatosEquipo,
  DatosReactivar,
  TicketConsulta
} from '../../shared/tipos'
import { manejar } from '../ipcSeguro'
import { personaEquipo } from './personaEquipo'
import { leerPrioridad } from './tickets'

// Los datos se vuelven a validar aqui: no se confia solo en la pantalla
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

  // Lo que se cambio de un ticket abierto, guardado junto. Se vuelve a validar:
  // si dejo el equipo, quien lo deja (con su cedula) y el modelo son obligatorios, como en Altas.
  manejar('modificacion:guardar-abierto', (_e, id: unknown, cambios: unknown) => {
    const c = (cambios ?? {}) as Partial<CambiosAbierto>
    let equipo: CambiosAbierto['equipo'] = null
    if (c.equipo?.dejo === true) {
      const e = (c.equipo.datos ?? {}) as Partial<DatosEquipo>
      const deja = personaEquipo(e.entregadoPor, e.entregadoCedula, 'quién deja el equipo')
      equipo = {
        dejo: true,
        datos: {
          entregadoPor: deja.nombre,
          entregadoCedula: deja.cedula,
          modelo: texto(e.modelo, 'el modelo del equipo')
        }
      }
    } else if (c.equipo?.dejo === false) {
      equipo = { dejo: false }
    }
    return guardarAbierto(hostname(), entero(id, 'el ticket'), {
      categoriaId: c.categoriaId == null ? null : entero(c.categoriaId, 'la categoría'),
      trabajo: c.trabajo == null ? null : String(c.trabajo).trim(),
      equipo,
      prioridad: leerPrioridad(c.prioridad)
    })
  })

  manejar('modificacion:reactivar', (_e, id: unknown, datos: DatosReactivar) => {
    // Si el equipo ya salio de TICs, quien lo trae de nuevo con su cedula (014 y 025)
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
