// Reglas de clave segura (migracion 032). Las mismas que revisa la base (revisar_clave_segura): aqui
// solo sirven para que la pantalla muestre en vivo que le falta a la clave antes de enviarla.
export interface ReglaClave {
  texto: string
  cumple: boolean
}

export function reglasClave(clave: string): ReglaClave[] {
  return [
    { texto: 'Al menos 8 caracteres', cumple: clave.length >= 8 },
    { texto: 'Una letra mayúscula', cumple: /[A-ZÁÉÍÓÚÜÑ]/.test(clave) },
    { texto: 'Una letra minúscula', cumple: /[a-záéíóúüñ]/.test(clave) },
    { texto: 'Un número', cumple: /[0-9]/.test(clave) },
    { texto: 'Sin espacios', cumple: clave !== '' && !/\s/.test(clave) }
  ]
}

export const claveSegura = (clave: string): boolean => reglasClave(clave).every((r) => r.cumple)
