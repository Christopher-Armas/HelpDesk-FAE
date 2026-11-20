import { revisarCedula } from '../../shared/cedula'

// Quien deja o quien retira el equipo (migracion 025): nombre y cedula obligatorios, la cedula con
// su digito verificador. Se vuelve a validar aqui: no se confia solo en la pantalla.
// que: "quien deja el equipo", "quien se lleva el equipo"...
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
