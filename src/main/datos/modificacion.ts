import { ESTADOS, type CambiosAbierto, type DatosReactivar } from '../../shared/tipos'
import { cambiar, enTransaccion } from './atencion'
import { recibeEquipos } from './tickets'

// Corrige el "Trabajo realizado" (la solucion) y la categoria de un ticket SOLUCIONADO. Es lo unico
// que se corrige de un ticket cerrado; la base lo deja en el historial con lo anterior y lo nuevo
// (014 y 038). La categoria tiene que ser una de las vigentes (lo revisa la base).
export function corregirTrabajo(
  pc: string,
  id: number,
  trabajo: string,
  categoriaId: number
): Promise<void> {
  return cambiar(pc, id, [ESTADOS.SOLUCIONADO], 'solucion = $3, categoria_id = $4', [
    trabajo,
    categoriaId
  ])
}

// Pone o cambia la categoria de un ticket abierto (PENDIENTE, EN PROCESO o EN ESPERA), antes de
// solucionarlo (038). La base exige que sea una de las vigentes y lo deja en el historial.
export function ponerCategoria(pc: string, id: number, categoriaId: number): Promise<void> {
  return cambiar(
    pc,
    id,
    [ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA],
    'categoria_id = $3',
    [categoriaId]
  )
}

// Reactiva un ARCHIVADO o un SOLUCIONADO: vuelve a EN PROCESO con el mismo numero (014).
// - Motivo: obligatorio en la pantalla; la base lo exige en los solucionados.
// - Tecnico: solo si el ticket no tenia (se archivo sin que nadie lo tomara).
// - Si el equipo ya salio de TICs, quien lo trae (con su cedula, 025) y el modelo; la base empieza
//   el plazo de nuevo.
export function reactivar(pc: string, id: number, datos: DatosReactivar): Promise<void> {
  return cambiar(
    pc,
    id,
    [ESTADOS.ARCHIVADO, ESTADOS.SOLUCIONADO],
    // Si el equipo ya salio (equipo_devuelto_en), se usan los datos nuevos aunque vengan vacios:
    // asi la base exige quien lo trae y no da por bueno el nombre anterior de Altas.
    // Si el equipo sigue en TICs o no hubo equipo, se conservan los de Altas.
    `estado_id = 2, tecnico_id = coalesce($3, tecnico_id), motivo_reactivacion = $4,
     equipo_entregado_por = CASE WHEN equipo_devuelto_en IS NOT NULL THEN $5 ELSE equipo_entregado_por END,
     equipo_marca_modelo = CASE WHEN equipo_devuelto_en IS NOT NULL THEN $6 ELSE equipo_marca_modelo END,
     equipo_entregado_cedula = CASE WHEN equipo_devuelto_en IS NOT NULL THEN $7 ELSE equipo_entregado_cedula END`,
    [datos.tecnicoId, datos.motivo, datos.entregadoPor, datos.modelo, datos.entregadoCedula]
  )
}

// Guarda junto lo que se cambio de un ticket abierto: la categoria, el trabajo
// realizado y si dejo o no el equipo en TICs. Todo en una transaccion: si una parte falla, no se
// guarda ninguna. Cada parte es un UPDATE aparte para que el historial tenga su propia nota
// ("Categoria corregida", "Trabajo realizado corregido", "Equipo recibido en TICs" o "Corregido: no
// dejo el equipo en TICs", 039).
// - Categoria y trabajo: en PENDIENTE, EN PROCESO o EN ESPERA (038). El trabajo vacio se borra; al
//   solucionar en Atencion, el campo empieza con el.
// - Equipo: solo en PENDIENTE o EN PROCESO. Si lo dejo, la base pone la fecha de hoy y el plazo de 7
//   dias empieza ahora (no reinicia el de un equipo ya recibido); no en los ultimos dias del ano,
//   igual que en Altas (031). Si no lo dejo, se borran la fecha, quien lo dejo, su cedula y el modelo.
export async function guardarAbierto(pc: string, id: number, c: CambiosAbierto): Promise<void> {
  if (c.equipo?.dejo) {
    const { permitido, dias } = await recibeEquipos()
    if (!permitido) throw new Error(`En los últimos ${dias} días del año no se reciben equipos.`)
  }
  const abiertos = [ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA]
  const conEquipo = [ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO]
  await enTransaccion(pc, async (cliente) => {
    const actualizar = async (
      estados: number[],
      asignaciones: string,
      valores: unknown[] = []
    ): Promise<void> => {
      const { rowCount } = await cliente.query(
        `UPDATE tickets SET ${asignaciones} WHERE id = $1 AND estado_id = ANY($2)`,
        [id, estados, ...valores]
      )
      if (rowCount === 0) {
        throw new Error('Otra PC ya cambió este ticket. Se actualizó la orden: revísela de nuevo.')
      }
    }
    if (c.categoriaId !== null) await actualizar(abiertos, 'categoria_id = $3', [c.categoriaId])
    if (c.trabajo !== null) {
      await actualizar(abiertos, "solucion = nullif(btrim($3), '')", [c.trabajo])
    }
    if (c.equipo?.dejo) {
      await actualizar(
        conEquipo,
        `equipo_recibido_en = coalesce(equipo_recibido_en, now()),
         equipo_entregado_por = nullif(btrim($3), ''), equipo_entregado_cedula = nullif(btrim($4), ''),
         equipo_marca_modelo = nullif(btrim($5), '')`,
        [c.equipo.datos.entregadoPor, c.equipo.datos.entregadoCedula, c.equipo.datos.modelo]
      )
    } else if (c.equipo) {
      await actualizar(
        conEquipo,
        `equipo_recibido_en = NULL, equipo_entregado_por = NULL, equipo_entregado_cedula = NULL,
         equipo_marca_modelo = NULL`
      )
    }
    // Prioridad y caso prioritario (067): solo si cambiaron, para no dejar una nota vacia en el
    // historial. Con caso prioritario la base la deja en Critica.
    if (c.prioridad) {
      await actualizar(abiertos, `prioridad = $3::smallint, caso_prioritario = $4`, [
        c.prioridad.nivel,
        c.prioridad.casoPrioritario
      ])
    }
  })
}
