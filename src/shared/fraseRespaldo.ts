// Frase con la que se cifran los respaldos. La revisan la pantalla, el proceso principal y
// guardar_clave_respaldo.ps1.
export const MINIMO_FRASE = 12
export const MAXIMO_FRASE = 100

// Lo que le falta a la frase, o null si esta bien. Solo letras y signos que se puedan escribir a mano
// y volver a teclear en otra PC: un espacio al inicio o al final no se ve en el papel.
export function problemaFrase(frase: string): string | null {
  if (frase.length < MINIMO_FRASE) return `Escriba al menos ${MINIMO_FRASE} caracteres.`
  if (frase.length > MAXIMO_FRASE) return `Escriba como máximo ${MAXIMO_FRASE} caracteres.`
  if (frase !== frase.trim()) return 'Quite los espacios del inicio o del final.'
  if (/\s{2}/.test(frase)) return 'Deje un solo espacio entre palabras.'
  if (!/^[\x20-\x7EáéíóúüñÁÉÍÓÚÜÑ]+$/.test(frase))
    return 'Use solo letras, números y signos comunes.'
  if (new Set(frase.toLowerCase()).size < 5) return 'Use una frase menos repetida.'
  return null
}

// Lo que paso despues de guardar la frase
export interface FraseCambiada {
  // El respaldo que se saco con la frase nueva; null si no salio
  respaldo: string | null
  // Por que no se pudo programar el respaldo automatico; null si quedo programado
  sinProgramar: string | null
}
