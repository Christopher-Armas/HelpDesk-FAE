import { describe, expect, it } from 'vitest'
import {
  fechaInforme,
  numeroInforme,
  htmlInformeTecnico,
  nombreInformeTecnico,
  type DatosInformeTecnico
} from './informeTecnico'

// Datos inventados (no son de personas reales)
const datos: DatosInformeTecnico = {
  codigo: 'FA-XX',
  numero: 'FA-XX-0001-O',
  fecha: '2026-10-20',
  ciudad: 'Quito D.M.',
  paraNombre: 'Coronel Persona de Prueba',
  paraCargo: 'Director de prueba',
  asunto: 'Informe técnico Fuente de Poder',
  // Pegado con saltos de linea: una sola vineta por parrafo (la linea en blanco separa)
  antecedente: 'Memorando de prueba\ncortado en dos líneas\n\nSegunda viñeta',
  desarrollo: 'Se revisó el equipo.',
  equipos: [
    {
      codigo: '400001',
      equipo: 'Fuente de poder',
      marcaModelo: 'ATX1 / MARCA',
      novedad: 'No enciende'
    },
    { codigo: '400002', equipo: 'Disco duro', marcaModelo: 'D1', novedad: 'Sectores <dañados>' }
  ],
  analisis: 'Primer párrafo\ncortado.\n\nSegundo párrafo.',
  conclusion: 'Conclusión de prueba.',
  recomendacion: 'Recomendación de prueba.',
  firmaNombre: 'Técnico de Prueba',
  firmaGrado: 'Sargento',
  firmaCargo: 'Tecnico Dpto. TIC DIRACE.'
}

describe('informe técnico', () => {
  it('escribe la fecha como en el modelo', () => {
    expect(fechaInforme('2026-10-20')).toBe('20 de octubre del 2026')
    expect(fechaInforme('2026-01-05')).toBe('5 de enero del 2026')
  })

  it('arma la tabla con una fila numerada por equipo', () => {
    const html = htmlInformeTecnico(datos, '')
    expect(html).toContain('<td class="centro">1</td>')
    expect(html).toContain('<td class="centro">2</td>')
    expect(html).toContain('FUENTE DE PODER')
    expect(html).toContain('ATX1<br>MARCA')
  })

  it('pone las partes del modelo y escapa lo que escribe el usuario', () => {
    const html = htmlInformeTecnico(datos, '')
    expect(html).toContain('Nro. FA-XX-0001-O')
    expect(html).toContain('Quito D.M., 20 de octubre del 2026')
    expect(html).toContain('Informe técnico Fuente de Poder. -')
    expect(html).toContain('<li>Memorando de prueba cortado en dos líneas</li>')
    expect(html).toContain('<li>Segunda viñeta</li>')
    expect(html.match(/<li>/g)).toHaveLength(2)
    expect(html).toContain('<p>Primer párrafo cortado.</p>')
    expect(html).toContain('<p>Segundo párrafo.</p>')
    expect(html).toContain('DIRECTOR DE PRUEBA')
    expect(html).toContain('Sectores &lt;dañados&gt;')
    expect(html).not.toContain('<dañados>')
  })

  it('arma el número con el código, el año, 4 cifras y -O', () => {
    expect(numeroInforme(' fa-ji-h ', 2026, 1)).toBe('FA-JI-H-2026-0001-O')
    expect(numeroInforme('FA-JI-H', 2027, 105)).toBe('FA-JI-H-2027-0105-O')
  })

  it('propone un nombre de archivo que Windows acepta', () => {
    expect(nombreInformeTecnico({ ...datos, numero: 'A/B:C' })).toBe('Informe técnico A-B-C')
  })
})
