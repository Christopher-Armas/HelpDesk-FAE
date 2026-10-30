import { revisarCedula } from '../../shared/cedula'

// Quién deja o quién retira el equipo (migración 025): nombre y cédula obligatorios, la cédula con
// su dígito verificador. Se vuelve a validar aquí: no se confía solo en la pantalla.
// que: "quién deja el equipo", "quién se lleva el equipo"...
export function personaEquipo(
  nombre: unknown,
  cedula: unknown,
  que: string
): { nombre: string; cedula: string } {
  const textoNombre = String(nombre ?? '').trim()
  if (!textoNombre) throw new Error(`Escriba ${que}.`)
  if (textoNombre.length > 150) throw new Error(`El nombre de ${que} es demasiado largo.`)
  const textoCedula = String(cedula ?? '').trim()
  if (!textoCedula) throw new Error(`Falta la cédula de ${que}.`)
  const revision = revisarCedula(textoCedula)
  if (!revision.valida) throw new Error(`Cédula de ${que}: ${revision.motivo}`)
  return { nombre: textoNombre, cedula: textoCedula }
}
