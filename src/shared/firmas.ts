// Cuántas firmas electrónicas tiene un PDF (migración 027): cada firma PAdES, la que pone FirmaEC,
// lleva su propio /ByteRange. No valida el certificado: eso se revisa con FirmaEC si hace falta.
export function contarFirmas(datos: Uint8Array): number {
  const texto = Array.from(datos, (b) => String.fromCharCode(b)).join('')
  return (texto.match(/\/ByteRange\s*\[/g) ?? []).length
}
