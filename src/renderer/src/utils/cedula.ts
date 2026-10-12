// Valida una cédula ecuatoriana de 10 dígitos (algoritmo módulo 10)
export function validarCedula(cedula: string): boolean {
  if (!/^\d{10}$/.test(cedula)) return false

  const provincia = Number(cedula.slice(0, 2))
  if (provincia < 1 || provincia > 24) return false
  // No se limita el tercer dígito: Guayas ya emite cédulas 096…

  let suma = 0
  for (let i = 0; i < 9; i++) {
    let valor = Number(cedula[i]) * (i % 2 === 0 ? 2 : 1)
    if (valor > 9) valor -= 9
    suma += valor
  }

  const verificador = (10 - (suma % 10)) % 10
  return verificador === Number(cedula[9])
}
