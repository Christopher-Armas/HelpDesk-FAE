// Palabras para "Buscar por nombre": en MAYÚSCULAS y sin tildes, como están los nombres en la base
// (la Ñ se queda). Solo cuentan las de 2 letras o más, y como máximo 6.
export function palabrasDeBusqueda(texto: string): string[] {
  return (
    texto
      .slice(0, 100)
      .toUpperCase()
      .normalize('NFD')
      // NFD separa la Ñ en N y tilde: aquí se vuelve a juntar
      .replace(/Ñ/g, 'Ñ')
      .replace(/[̀-ͯ]/g, '')
      .split(/[^A-ZÑ]+/)
      .filter((p) => p.length >= 2)
      .slice(0, 6)
  )
}
