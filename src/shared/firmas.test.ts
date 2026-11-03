import { describe, expect, it } from 'vitest'
import { contarFirmas } from './firmas'

const pdf = (texto: string): Uint8Array => new TextEncoder().encode(texto)

describe('contarFirmas', () => {
  it('cuenta una firma por cada /ByteRange', () => {
    expect(contarFirmas(pdf('%PDF-1.7 /Type /Sig /ByteRange [0 10 20 30]'))).toBe(1)
    expect(contarFirmas(pdf('%PDF-1.7 /ByteRange[0 1 2 3] ... /ByteRange [4 5 6 7]'))).toBe(2)
  })

  it('un PDF sin firmar tiene cero', () => {
    expect(contarFirmas(pdf('%PDF-1.7 hoja de trabajo sin firmar'))).toBe(0)
  })
})
