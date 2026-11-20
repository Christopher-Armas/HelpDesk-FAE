// Formato de telefono del escalafon (igual que el CHECK de tickets en db/002_telefono_ticket.sql)
// Celular: 09 + 8 digitos. Fijo: 0 + codigo de provincia (2 a 7) + 7 digitos.
// Se comparte entre el proceso principal y la pantalla

export function telefonoValido(telefono: string): boolean {
  return /^(09\d{8}|0[2-7]\d{7})$/.test(telefono)
}
