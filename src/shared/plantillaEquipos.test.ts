import { describe, expect, it } from 'vitest'
import {
  COLUMNAS_PLANTILLA,
  esTituloDePlantilla,
  revisarPlantilla,
  type CatalogosPlantilla,
  type ClavePlantilla
} from './plantillaEquipos'

const cat: CatalogosPlantilla = {
  repartos: [{ id: 1, nombre: 'COMACO' }],
  directorias: [{ id: 5, nombre: 'DIRTIC', secciones: [{ id: 9, nombre: 'REDES' }] }],
  ubicaciones: [{ id: 1, nombre: 'BODEGA TICS' }],
  cedulas: new Set(['1710034065', '0912345675']),
  codigos: new Set(['FAE-YA']),
  series: new Set(['SERIE-YA'])
}

// Una fila de la plantilla con los datos dados
const fila = (datos: Partial<Record<ClavePlantilla, string>>): string[] =>
  COLUMNAS_PLANTILLA.map((c) => datos[c.clave] ?? '')

const revisar = (
  ...filas: Partial<Record<ClavePlantilla, string>>[]
): ReturnType<typeof revisarPlantilla> => revisarPlantilla(filas.map(fila), 2, cat)

describe('plantilla de equipos', () => {
  it('reconoce solo su propia fila de títulos', () => {
    expect(esTituloDePlantilla(COLUMNAS_PLANTILLA.map((c) => c.titulo))).toBe(true)
    expect(esTituloDePlantilla(COLUMNAS_PLANTILLA.map((c) => c.titulo.toLowerCase()))).toBe(true)
    expect(esTituloDePlantilla(['ID EQUIPO', 'SERIE'])).toBe(false)
  })

  it('carga una fila completa con custodio del escalafón, directoría y sección', () => {
    const { validas, errores } = revisar({
      codigo: ' fae 001 ',
      tipo: 'laptop',
      mac: '10-7c-61-4e-fa-8c',
      ip: '10.0.0.5',
      correo: 'JPerez@FAE.mil.ec',
      reparto: 'comaco',
      directoria: 'DIRTIC',
      seccion: 'redes',
      cedula: '912345675'
    })
    expect(errores).toEqual([])
    expect(validas[0]).toMatchObject({
      fila: 2,
      custodio: { cedula: '0912345675' },
      ficha: {
        codigo: 'FAE 001',
        tipo: 'LAPTOP',
        propiedad: 'INSTITUCIONAL',
        mac: '10:7C:61:4E:FA:8C',
        correo: 'jperez@fae.mil.ec',
        repartoId: 1,
        directoriaId: 5,
        seccionId: 9
      }
    })
  })

  it('043: acepta un equipo sin código ni serie, con conexión y Directorio Activo', () => {
    const { validas, errores } = revisar({
      reparto: 'COMACO',
      lugar: 'BODEGA TICS',
      conexion: 'wi-fi',
      directorioActivo: 'agregado'
    })
    expect(errores).toEqual([])
    expect(validas[0].ficha).toMatchObject({
      codigo: '',
      serial: '',
      conexion: 'WIFI',
      directorioActivo: 'AGREGADO'
    })
  })

  it('acepta un custodio sin cédula o un lugar, y salta las filas vacías', () => {
    const { validas, errores } = revisar(
      { serial: 'abc123', reparto: 'COMACO', custodio: 'sgos perez' },
      {},
      { codigo: 'FAE-2', reparto: 'COMACO', lugar: 'bodega tics' }
    )
    expect(errores).toEqual([])
    expect(validas.map((v) => [v.fila, v.custodio])).toEqual([
      [2, { nombre: 'SGOS PEREZ', repartoId: 1 }],
      [4, { ubicacionId: 1 }]
    ])
  })

  it('rechaza con la fila y el motivo; no deja pasar ninguna fila con error', () => {
    const { validas, errores } = revisar(
      { codigo: 'S/N', reparto: 'COMACO', lugar: 'BODEGA TICS', conexion: 'FIBRA' },
      { codigo: 'FAE-YA', reparto: 'OTRO', cedula: '1712345675', lugar: 'BODEGA TICS' },
      {
        serial: 'X1',
        tipo: 'TABLET',
        correo: 'malo',
        mac: 'zz',
        ip: '300.1.1.1',
        reparto: 'COMACO'
      },
      { codigo: 'FAE-9', reparto: 'COMACO', cedula: '1712345675' },
      { codigo: 'FAE-10', reparto: 'COMACO', seccion: 'REDES', lugar: 'SALA' }
    )
    expect(validas).toEqual([])
    expect(errores.map((e) => e.fila)).toEqual([2, 3, 4, 5, 6])
    expect(errores[0].motivo).toMatch(/no es un código del bien.*conexión "FIBRA"/)
    expect(errores[1].motivo).toMatch(/ya está en el panel.*no es de la lista.*una sola columna/)
    expect(errores[2].motivo).toMatch(/tipo.*MAC.*IP.*correo.*falta el custodio/)
    expect(errores[3].motivo).toMatch(/no consta en el escalafón/)
    expect(errores[4].motivo).toMatch(/necesita su directoría.*lugar "SALA" no es de la lista/)
  })

  it('no deja repetir un código ni una serie dentro del mismo archivo', () => {
    const { errores } = revisar(
      { codigo: 'FAE-1', serial: 'S1', reparto: 'COMACO', lugar: 'BODEGA TICS' },
      { codigo: 'fae-1', reparto: 'COMACO', lugar: 'BODEGA TICS' },
      { serial: 's1', reparto: 'COMACO', lugar: 'BODEGA TICS' }
    )
    expect(errores).toEqual([
      { fila: 3, motivo: 'el código FAE-1 se repite (ya está en la fila 2)' },
      { fila: 4, motivo: 'la serie S1 se repite (ya está en la fila 2)' }
    ])
  })
})
