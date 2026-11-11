import { ESTADOS, type DatosEquipo, type DatosReactivar } from '../../shared/tipos'
import { cambiar } from './atencion'
import { recibeEquipos } from './tickets'

// Corrige el "Trabajo realizado" (la solución) y la categoría de un ticket SOLUCIONADO. Es lo único
// que se corrige de un ticket cerrado; la base lo deja en el historial con lo anterior y lo nuevo
// (014 y 038). La categoría tiene que ser una de las vigentes (lo revisa la base).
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

// Pone o cambia la categoría de un ticket abierto (PENDIENTE, EN PROCESO o EN ESPERA), antes de
// solucionarlo (Rosa, 038). La base exige que sea una de las vigentes y lo deja en el historial.
export function ponerCategoria(pc: string, id: number, categoriaId: number): Promise<void> {
  return cambiar(
    pc,
    id,
    [ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA],
    'categoria_id = $3',
    [categoriaId]
  )
}

// Reactiva un ARCHIVADO o un SOLUCIONADO: vuelve a EN PROCESO con el mismo número (014).
// - Motivo: obligatorio en la pantalla; la base lo exige en los solucionados.
// - Técnico: solo si el ticket no tenía (se archivó sin que nadie lo tomara).
// - Si el equipo ya salió de TICs, quién lo trae (con su cédula, 025) y el modelo; la base empieza
//   el plazo de nuevo.
export function reactivar(pc: string, id: number, datos: DatosReactivar): Promise<void> {
  return cambiar(
    pc,
    id,
    [ESTADOS.ARCHIVADO, ESTADOS.SOLUCIONADO],
    // Si el equipo ya salió (equipo_devuelto_en), se usan los datos nuevos aunque vengan vacíos:
    // así la base exige quién lo trae y no da por bueno el nombre anterior de Altas.
    // Si el equipo sigue en TICs o no hubo equipo, se conservan los de Altas.
    `estado_id = 2, tecnico_id = coalesce($3, tecnico_id), motivo_reactivacion = $4,
     equipo_entregado_por = CASE WHEN equipo_devuelto_en IS NOT NULL THEN $5 ELSE equipo_entregado_por END,
     equipo_marca_modelo = CASE WHEN equipo_devuelto_en IS NOT NULL THEN $6 ELSE equipo_marca_modelo END,
     equipo_entregado_cedula = CASE WHEN equipo_devuelto_en IS NOT NULL THEN $7 ELSE equipo_entregado_cedula END`,
    [datos.tecnicoId, datos.motivo, datos.entregadoPor, datos.modelo, datos.entregadoCedula]
  )
}

// Anota el trabajo realizado de un ticket abierto (PENDIENTE, EN PROCESO o EN ESPERA) antes de
// solucionarlo (Rosa, 2026-11-11). Al solucionar en Atención, el campo empieza con él. Vacío lo borra.
// La base lo deja en el historial ("Trabajo realizado corregido").
export function anotarTrabajo(pc: string, id: number, trabajo: string): Promise<void> {
  return cambiar(
    pc,
    id,
    [ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO, ESTADOS.EN_ESPERA],
    "solucion = nullif(btrim($3), '')",
    [trabajo]
  )
}

// Corrige si la persona dejó o no el equipo en TICs (Rosa, 039). Solo en PENDIENTE o EN PROCESO.
// - Con equipo: quién lo deja, su cédula y el modelo; la base pone la fecha de hoy y el plazo de 7
//   días empieza ahora. No en los últimos días del año, igual que en Altas (031).
// - Sin equipo (equipo null): se borran la fecha, quién lo dejó, su cédula y el modelo.
// La base lo deja en el historial con lo anterior.
export async function cambiarEquipoEnTics(
  pc: string,
  id: number,
  equipo: DatosEquipo | null
): Promise<void> {
  const abiertos = [ESTADOS.PENDIENTE, ESTADOS.EN_PROCESO]
  if (!equipo) {
    return cambiar(
      pc,
      id,
      abiertos,
      `equipo_recibido_en = NULL, equipo_entregado_por = NULL, equipo_entregado_cedula = NULL,
       equipo_marca_modelo = NULL`
    )
  }
  const { permitido, dias } = await recibeEquipos()
  if (!permitido) {
    throw new Error(`En los últimos ${dias} días del año no se reciben equipos.`)
  }
  return cambiar(
    pc,
    id,
    abiertos,
    // Solo si todavía no lo tenía: así no se reinicia el plazo de un equipo ya recibido
    `equipo_recibido_en = coalesce(equipo_recibido_en, now()), equipo_entregado_por = $3,
     equipo_entregado_cedula = $4, equipo_marca_modelo = $5`,
    [equipo.entregadoPor, equipo.entregadoCedula, equipo.modelo]
  )
}
