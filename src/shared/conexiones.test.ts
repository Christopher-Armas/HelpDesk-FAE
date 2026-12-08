import { describe, expect, it } from 'vitest'
import { compararVersiones, versionMasNueva } from './conexiones'

describe('versiones de las PCs', () => {
  it('compara por número, no como texto', () => {
    expect(compararVersiones('1.0.11', '1.0.6')).toBeGreaterThan(0)
    expect(compararVersiones('1.0.6', '1.1')).toBeLessThan(0)
    expect(compararVersiones('1.0', '1.0.0')).toBe(0)
  })
  it('encuentra la más nueva de la lista', () => {
    expect(versionMasNueva([{ version: '1.0.6' }, { version: '1.0.11' }, { version: '' }])).toBe(
      '1.0.11'
    )
    expect(versionMasNueva([])).toBe('')
  })
})
