// Validación usa el algoritmo módulo 10 usado por el registro civil
// Se comparte entre el proceso principal y la pantalla

export type ResultadoCedula = { valida: true } | { valida: false; motivo: string }

export function revisarCedula(cedula: string): ResultadoCedula {
  if (!/^\d*$/.test(cedula)) return { valida: false, motivo: 'Solo se permiten números.' }
  if (cedula.length < 10) return { valida: false, motivo: `Faltan ${10 - cedula.length} dígitos.` }
  if (cedula.length > 10) return { valida: false, motivo: 'La cédula tiene 10 dígitos.' }

  // Los dos primeros dígitos se toma en cuenta para el codigo de la provincia
  const provincia = Number(cedula.slice(0, 2))
  if (provincia < 1 || provincia > 24) {
    return { valida: false, motivo: `El código de provincia ${cedula.slice(0, 2)} no existe.` }
  }
  // Tambien se tomo en cuenta para el caso de Guayas

  // Coeficientes 2,1,2,1…: si el producto pasa de 9 se le resta 9
  let suma = 0
  for (let i = 0; i < 9; i++) {
    let valor = Number(cedula[i]) * (i % 2 === 0 ? 2 : 1)
    if (valor > 9) valor -= 9
    suma += valor
  }
  const verificador = (10 - (suma % 10)) % 10
  if (verificador !== Number(cedula[9])) {
    return { valida: false, motivo: 'No se pudo verificar, la cédula no es válida.' }
  }
  return { valida: true }
}

export function validarCedula(cedula: string): boolean {
  return revisarCedula(cedula).valida
}
