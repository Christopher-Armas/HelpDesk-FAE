// Palabras para "Buscar por nombre": en MAYUSCULAS y sin tildes, como estan los nombres en la base
// (la N se queda). Solo cuentan las de 2 letras o mas, y como maximo 6.
export function palabrasDeBusqueda(texto: string): string[] {
  return (
    texto
      .slice(0, 100)
      .toUpperCase()
      .normalize('NFD')
      // NFD separa la N en N y tilde: aqui se vuelve a juntar
      .replace(/Ñ/g, 'Ñ')
      .replace(/[̀-ͯ]/g, '')
      .split(/[^A-ZÑ]+/)
      .filter((p) => p.length >= 2)
      .slice(0, 6)
  )
}
