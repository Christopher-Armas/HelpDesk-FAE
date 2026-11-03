import { describe, expect, it } from 'vitest'
import { correoHojaSolucionada } from './avisoCorreo'

describe('correoHojaSolucionada', () => {
  it('dice el número, la solución y cómo devolver la hoja firmada', () => {
    const { asunto, cuerpo } = correoHojaSolucionada({
      numero: '013',
      solicitante: 'CRNL PEREZ JUAN',
      descripcion: 'Impresora no imprime',
      solucion: 'Se reinició la cola',
      archivo: 'Hoja de trabajo 013-2026 - CRNL PEREZ JUAN.pdf'
    })
    expect(asunto).toBe('HelpDesk TIC - Ticket N.º 013 solucionado: firme su hoja de trabajo')
    expect(cuerpo).toContain('Solución: Se reinició la cola')
    expect(cuerpo).toContain('fírmela con FirmaEC')
    expect(cuerpo).toContain('Hoja de trabajo 013-2026 - CRNL PEREZ JUAN.pdf')
  })
})
