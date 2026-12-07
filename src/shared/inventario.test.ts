import { describe, expect, it } from 'vitest'
import {
  ajustarMapeo,
  aplicarFormato,
  cruzarResponsable,
  directoriaDe,
  elegirTitulos,
  formatoDeMapeo,
  macBuscada,
  normalizarCodigo,
  normalizarMac,
  normalizarSerie,
  palabrasNombre,
  problemaDeMapeo,
  revisarInventario,
  sugerirMapeo
} from './inventario'

// Titulos de la hoja "4. Equipos Informaticos" de la plantilla de activos de informacion
const TITULOS = [
  'ORD',
  'ID EQUIPO',
  'SERIAL',
  'MARCA',
  'MODELO',
  'NOMBRE',
  'MAC',
  'IP',
  'SISTEMA OPERATIVO',
  'ALMACENAMIENTO',
  'PROCESADOR',
  'MEMORIA',
  'UBICACIÓN',
  'ÁREA ASIGNADA',
  'RESPONSABLE',
  'EMPRESA'
]

// Titulos como los exporta OCS Inventory (inventados a partir de su consola en espanol)
const TITULOS_OCS = [
  'Nombre',
  'TAG',
  'Usuario',
  'Sistema operativo',
  'RAM (MB)',
  'Procesador',
  'Dirección IP',
  'Fabricante',
  'Modelo',
  'Número de serie',
  'Último inventario'
]

describe('sugerirMapeo', () => {
  it('reconoce los títulos de la plantilla de activos', () => {
    expect(sugerirMapeo(TITULOS)).toEqual({
      codigo: 1,
      serial: 2,
      marca: 3,
      modelo: 4,
      nombre: 5,
      mac: 6,
      ip: 7,
      sistema: 8,
      almacenamiento: 9,
      procesador: 10,
      memoria: 11,
      ubicacion: 12,
      area: 13,
      responsable: 14
    })
  })

  it('reconoce los de OCS Inventory: el TAG es la cédula', () => {
    expect(sugerirMapeo(TITULOS_OCS)).toEqual({
      nombre: 0,
      tag: 1,
      usuario: 2,
      sistema: 3,
      memoria: 4,
      procesador: 5,
      ip: 6,
      marca: 7,
      modelo: 8,
      serial: 9
    })
  })

  it('reconoce títulos hechos a mano por su palabra clave', () => {
    expect(
      sugerirMapeo(['N°', 'Código Bien', 'Serie PC', 'MAC Address', 'Cédula Custodio', 'Tipo'])
    ).toEqual({ codigo: 1, serial: 2, mac: 3, cedula: 4, tipo: 5 })
  })

  it('reconoce los nombres internos de OCS y los de su consola en inglés', () => {
    expect(sugerirMapeo(['TAG', 'NAME', 'USERID', 'SSN', 'MACADDR', 'DISKSIZE', 'OSNAME'])).toEqual(
      {
        tag: 0,
        nombre: 1,
        usuario: 2,
        serial: 3,
        mac: 4,
        almacenamiento: 5,
        sistema: 6
      }
    )
    // La velocidad del procesador no es su modelo
    expect(
      sugerirMapeo(['Account info: TAG', 'Computer', 'User', 'Operating system', 'CPU (MHz)'])
    ).toEqual({ tag: 0, nombre: 1, usuario: 2, sistema: 3 })
  })

  it('"DIRECCIÓN IP" es la IP y "DIRECCIÓN" sola es la ubicación', () => {
    expect(sugerirMapeo(['DIRECCIÓN IP', 'DIRECCIÓN'])).toEqual({ ip: 0, ubicacion: 1 })
  })
})

describe('elegirTitulos', () => {
  it('encuentra la fila de títulos aunque haya una portada y un título arriba', () => {
    const portada = [['MINISTERIO DE DEFENSA'], ['Instrucciones', 'para', 'llenar']]
    const equipos = [['EQUIPOS INFORMÁTICOS'], [], TITULOS, ['1', 'EQ-1']]
    expect(elegirTitulos([portada, equipos])).toMatchObject({ hoja: 1, fila: 2 })
  })

  it('con títulos que no conoce, toma la fila con más texto', () => {
    const r = elegirTitulos([
      [
        ['Cosa A', 'Cosa B', 'Cosa C'],
        ['1', '2', '3']
      ]
    ])
    expect(r).toEqual({ hoja: 0, fila: 0, titulos: ['Cosa A', 'Cosa B', 'Cosa C'] })
  })

  it('un archivo sin texto no tiene títulos', () => {
    expect(
      elegirTitulos([
        [
          ['1', '2'],
          ['3', '4']
        ]
      ])
    ).toBeNull()
  })
})

describe('formatos guardados', () => {
  it('se guardan por título y sirven aunque las columnas cambien de orden', () => {
    const formato = formatoDeMapeo(['Serie PC', 'Host'], { serial: 0, nombre: 1 })
    expect(formato).toEqual({ serial: 'SERIEPC', nombre: 'HOST' })
    const otroOrden = ['Host', 'Otra', 'Serie PC']
    expect(aplicarFormato(otroOrden, [{ nombre: 'Matriz', mapeo: formato }])).toEqual({
      formato: 'Matriz',
      mapeo: { serial: 2, nombre: 0 }
    })
  })

  it('no se usa si al archivo le falta uno de sus títulos', () => {
    const formatos = [{ nombre: 'Matriz', mapeo: { serial: 'SERIEPC', nombre: 'HOST' } }]
    expect(aplicarFormato(['Host'], formatos)).toBeNull()
  })
})

describe('problemaDeMapeo', () => {
  it('pide algo que reconozca el equipo y una columna para un solo dato', () => {
    expect(problemaDeMapeo({ marca: 0 }, 3)).toMatch(/reconocer el equipo/)
    expect(problemaDeMapeo({ serial: 0, marca: 0 }, 3)).toMatch(/dos datos/)
    expect(problemaDeMapeo({ serial: 5 }, 3)).toMatch(/no existe/)
    expect(problemaDeMapeo({ mac: 1 }, 3)).toBeNull()
  })
})

describe('revisarInventario', () => {
  const mapeo = sugerirMapeo(TITULOS)
  // Datos inventados
  const fila = (codigo: string, serial = 'esw123', responsable = 'SUBS PEREZ JUAN'): string[] => [
    '1',
    codigo,
    serial,
    'hp',
    'ProDesk  400',
    'pc-finanzas-01',
    '10-7c-61-4e-fa-8c',
    '10.0.0.1',
    'WINDOWS 11',
    '480 GB',
    'CORE I3',
    '8 GB',
    'dirace',
    'finanzas',
    responsable,
    'EMPRESA X'
  ]

  it('limpia cada equipo, guarda las columnas sin relacionar y avisa los repetidos', () => {
    const { validas, errores } = revisarInventario(
      [fila(' esw 123 '), ['', ''], fila('ESW 123'), fila('34417185.0', 'OTRA')],
      mapeo,
      TITULOS,
      7
    )
    expect(validas.map((v) => v.codigo)).toEqual(['ESW 123', '34417185'])
    expect(validas[0]).toMatchObject({
      fila: 7,
      serial: 'ESW123',
      marca: 'HP',
      modelo: 'ProDesk 400',
      nombre: 'PC-FINANZAS-01',
      mac: '10:7C:61:4E:FA:8C',
      ubicacion: 'DIRACE',
      area: 'FINANZAS',
      responsable: 'SUBS PEREZ JUAN',
      otros: { EMPRESA: 'EMPRESA X' }
    })
    expect(errores.map((e) => [e.fila, e.motivo])).toEqual([[9, 'Repetido: ya está en la fila 7.']])
  })

  it('sin código del bien se reconoce por la serie; "S/N" no es código ni serie', () => {
    const { validas, errores } = revisarInventario(
      [fila('S/N', 'ABC1'), fila('', 'To be filled by O.E.M.'), fila('EQ. NUEVO', 'S/N')],
      { codigo: 1, serial: 2 },
      TITULOS,
      7
    )
    expect(validas.map((v) => [v.codigo, v.serial])).toEqual([[null, 'ABC1']])
    expect(errores.map((e) => e.fila)).toEqual([8, 9])
    expect(errores[0].motivo).toMatch(/no tiene código del bien, serie, MAC, nombre ni IP/)
  })

  it('el TAG con la cédula une al responsable; una cédula inválida no se toma', () => {
    const { validas } = revisarInventario(
      [
        ['PC-1', '1712345675'],
        ['PC-2', '123'],
        ['PC-3', '712345675']
      ],
      { nombre: 0, cedula: 1 },
      ['Nombre', 'TAG'],
      2
    )
    expect(validas.map((v) => v.cedula)).toEqual(['1712345675', null, null])
  })

  it('OCS: TAG sin el cero, usuario de Windows que no es el responsable y MB sin unidad', () => {
    const titulos = ['NAME', 'TAG', 'USERID', 'MEMORY', 'DISKSIZE']
    const { validas } = revisarInventario(
      [
        ['PC-1', '102030405', 'jperez', '8192', '476940'],
        ['PC-2', '', 'HP', '512', ''],
        ['PC-3', 'SIN TAG', '', '8 GB', '480 GB']
      ],
      sugerirMapeo(titulos),
      titulos,
      2
    )
    expect(validas[0]).toMatchObject({
      tag: '0102030405',
      usuario: 'jperez',
      responsable: null,
      memoria: '8 GB',
      almacenamiento: '466 GB'
    })
    expect(validas[1]).toMatchObject({
      tag: null,
      cedula: null,
      usuario: 'HP',
      responsable: null,
      memoria: '512 MB'
    })
    // Un TAG que no es una cedula no se pierde
    expect(validas[2]).toMatchObject({ tag: null, otros: { TAG: 'SIN TAG' }, memoria: '8 GB' })
  })

  it('la misma IP con otra serie es otro equipo; sin serie ni MAC, está repetido', () => {
    const { validas, errores } = revisarInventario(
      [
        ['A1', '10.0.0.5'],
        ['B2', '10.0.0.5'],
        ['', '10.0.0.5']
      ],
      { serial: 0, ip: 1 },
      ['SERIE', 'IP'],
      2
    )
    expect(validas.map((v) => v.serial)).toEqual(['A1', 'B2'])
    expect(errores.map((e) => e.fila)).toEqual([4])
  })

  it('una marca o una cuenta de fábrica no es el responsable; las listas se entienden', () => {
    const { validas } = revisarInventario(
      [['PC-1', 'hp', 'Wi-Fi', 'Sí', 'personal', 'sin correo']],
      { nombre: 0, responsable: 1, conexion: 2, directorioActivo: 3, propiedad: 4, correo: 5 },
      ['A', 'B', 'C', 'D', 'E', 'F'],
      2
    )
    expect(validas[0]).toMatchObject({
      responsable: null,
      conexion: 'WIFI',
      directorioActivo: 'AGREGADO',
      propiedad: 'PERSONAL',
      correo: null
    })
  })

  it('la marca y el modelo de relleno ("To be filled by O.E.M.") no se guardan', () => {
    const { validas } = revisarInventario(
      [['PC-1', 'To be filled by O.E.M.', 'System Product Name']],
      { nombre: 0, marca: 1, modelo: 2 },
      ['Nombre', 'Fabricante', 'Modelo'],
      2
    )
    expect(validas[0]).toMatchObject({ marca: null, modelo: null })
  })

  it('sin nada más, la IP reconoce el equipo; "PERSONAL" marca un equipo personal', () => {
    const { validas, errores } = revisarInventario(
      [
        ['PERSONAL', 'PERSONAL', '10.0.0.5'],
        ['', '', '10.0.0.6'],
        ['', '', '10.0.0.6'],
        ['', '', '']
      ],
      { codigo: 0, serial: 1, ip: 2 },
      ['ID', 'SERIAL', 'IP'],
      2
    )
    expect(validas.map((v) => [v.codigo, v.serial, v.ip, v.otros])).toEqual([
      [null, null, '10.0.0.5', { Equipo: 'PERSONAL' }],
      [null, null, '10.0.0.6', null]
    ])
    expect(errores.map((e) => [e.fila, e.equipo])).toEqual([[4, 'IP 10.0.0.6']])
  })

  it('una capacidad en la columna del código es una columna corrida', () => {
    const { errores } = revisarInventario([fila('16,00 GB')], mapeo, TITULOS, 7)
    expect(errores[0].motivo).toMatch(/parece una capacidad/)
  })
})

describe('normalizar', () => {
  it('el código queda como en los tickets', () => {
    expect(normalizarCodigo('  fae-cpu   0123 ')).toBe('FAE-CPU 0123')
  })

  it('la MAC queda con dos puntos; si vienen varias, la primera', () => {
    expect(normalizarMac('10-7c-61-4e-fa-8c')).toBe('10:7C:61:4E:FA:8C')
    expect(normalizarMac('107C614EFA8C / AA:BB:CC:DD:EE:FF')).toBe('10:7C:61:4E:FA:8C')
    expect(normalizarMac('00:00:00:00:00:00')).toBeNull()
    expect(normalizarMac('sin red')).toBeNull()
    // Errores de tipeo: la letra O por el cero, la S por el 5, una coma por un guion
    expect(normalizarMac('1O-7C-61-4E-FA-8S')).toBe('10:7C:61:4E:FA:85')
    expect(normalizarMac('10,7c-61-4e-fa-8c')).toBe('10:7C:61:4E:FA:8C')
    // Una IP o una palabra en la columna de la MAC no son una MAC
    expect(normalizarMac('10.160.13.234')).toBeNull()
    expect(normalizarMac('PERSONAL')).toBeNull()
  })

  it('las series de relleno de los fabricantes no son una serie', () => {
    expect(normalizarSerie('Default string')).toBeNull()
    expect(normalizarSerie('System Serial Number')).toBeNull()
    expect(normalizarSerie(' mxl1234abc ')).toBe('MXL1234ABC')
  })
})

describe('cruzarResponsable', () => {
  const persona = (cedula: string, nombres: string): { cedula: string; palabras: Set<string> } => ({
    cedula,
    palabras: new Set(palabrasNombre(nombres))
  })
  const personas = [
    persona('1712345675', 'TOAPANTA PEREZ CARLOS ANDRES'),
    persona('0912345675', 'MUÑOZ LOPEZ ANA'),
    persona('0102030405', 'MUÑOZ RUIZ ANA MARIA')
  ]
  const grados = new Set(['SUBS', 'SGOS', 'CBOP'])

  it('encuentra a la persona sin el grado y sin importar el orden', () => {
    expect(cruzarResponsable('SUBS CARLOS TOAPANTA', personas, grados)).toBe('1712345675')
  })

  it('si hay varias o ninguna, lo dice', () => {
    expect(cruzarResponsable('CBOP ANA MUÑOZ', personas, grados)).toBe('varias')
    expect(cruzarResponsable('SGOS PEDRO NADIE', personas, grados)).toBeNull()
    expect(cruzarResponsable('SUBS', personas, grados)).toBeNull()
  })
})

describe('cruzarResponsable con grado y reparto', () => {
  const persona = (
    cedula: string,
    nombres: string,
    grado: string,
    repartoId: number
  ): { cedula: string; palabras: Set<string>; grado: string; repartoId: number } => ({
    cedula,
    palabras: new Set(palabrasNombre(nombres)),
    grado,
    repartoId
  })
  // Tres personas inventadas con el mismo nombre corto
  const personas = [
    persona('1', 'PEREZ LOPEZ JUAN CARLOS', 'SGOS', 18),
    persona('2', 'PEREZ RUIZ JUAN ANDRES', 'CBOP', 18),
    persona('3', 'PEREZ MORA JUAN JOSE', 'CBOP', 5)
  ]
  const grados = new Set(['SGOS', 'CBOP', 'SPNR'])

  it('el grado y después el reparto deciden entre varios', () => {
    expect(cruzarResponsable('JUAN PEREZ', personas, grados)).toBe('varias')
    expect(cruzarResponsable('SGOS JUAN PEREZ', personas, grados)).toBe('1')
    expect(cruzarResponsable('CBOP JUAN PEREZ', personas, grados)).toBe('varias')
    expect(cruzarResponsable('CBOP JUAN PEREZ', personas, grados, 18)).toBe('2')
  })

  it('entiende el grado mal escrito ("CABOP")', () => {
    expect(cruzarResponsable('CABOP JUAN PEREZ', personas, grados, 5)).toBe('3')
  })
})

describe('directoriaDe', () => {
  const catalogo = [
    {
      id: 9,
      nombre: 'DIRACE',
      secciones: [
        { id: 1, nombre: 'TRANSPORTE' },
        { id: 2, nombre: 'ABASTEC' }
      ]
    },
    {
      id: 20,
      nombre: 'FINANZAS',
      secciones: [
        { id: 3, nombre: 'TESORERIA' },
        { id: 4, nombre: 'CONTABILID' }
      ]
    },
    { id: 12, nombre: 'MANTO', secciones: [] },
    { id: 11, nombre: 'SEGRAL', secciones: [] }
  ]

  it('reconoce la directoría como la escriben y la sección por el área o en la ubicación', () => {
    expect(directoriaDe('FINANZAS', 'CONTABILIDAD', catalogo)).toEqual({
      directoriaId: 20,
      seccionId: 4
    })
    expect(directoriaDe('FINANZAS TESORERIA', null, catalogo)).toEqual({
      directoriaId: 20,
      seccionId: 3
    })
    expect(directoriaDe('DIRACE TRANSPORTACION', null, catalogo)).toEqual({
      directoriaId: 9,
      seccionId: 1
    })
    expect(directoriaDe('Mantenimiento', 'APOYO', catalogo)).toEqual({
      directoriaId: 12,
      seccionId: null
    })
    expect(directoriaDe('ARCHIVO CENTRAL /SEGRAL', null, catalogo)).toEqual({
      directoriaId: 11,
      seccionId: null
    })
    expect(directoriaDe('COMPRAS PUBLICAS', null, catalogo)).toBeNull()
  })
})

describe('macBuscada', () => {
  it('reconoce una MAC escrita de cualquier forma, pero no una cédula ni una IP', () => {
    expect(macBuscada('10-7c-61-4e-fa-8c')).toBe('107C614EFA8C')
    expect(macBuscada('107C614EFA8C')).toBe('107C614EFA8C')
    expect(macBuscada('10:7c:61')).toBe('107C61')
    expect(macBuscada('1712345675')).toBeNull()
    expect(macBuscada('10.0.0.15')).toBeNull()
    expect(macBuscada('')).toBeNull()
  })
})

describe('ajustarMapeo', () => {
  it('DOMINIO es si esta agregado, no el nombre del dominio que trae OCS', () => {
    const mapeo = sugerirMapeo(['SERIE', 'DOMINIO'])
    expect(mapeo).toEqual({ serial: 0, directorioActivo: 1 })
    expect(
      ajustarMapeo(mapeo, [
        ['A1', 'AGREGADO'],
        ['A2', '']
      ])
    ).toEqual(mapeo)
    expect(
      ajustarMapeo(mapeo, [
        ['A1', 'WORKGROUP'],
        ['A2', 'fae.local']
      ])
    ).toEqual({ serial: 0 })
  })
  it('"USUARIO" es la persona si trae nombres y no hay TAG; con TAG es la cuenta de Windows', () => {
    const datos = [['SUBS PEREZ JUAN'], ['SGOS RUIZ ANA']]
    expect(ajustarMapeo({ usuario: 0 }, datos)).toEqual({ responsable: 0 })
    expect(ajustarMapeo({ usuario: 0 }, [['jperez'], ['HP']])).toEqual({ usuario: 0 })
    expect(ajustarMapeo({ usuario: 0, tag: 1 }, datos)).toEqual({ usuario: 0, tag: 1 })
  })

  it('no toma "NOMBRE" como nombre del equipo si es el mismo responsable', () => {
    const datos = [
      ['SUBS JUAN PEREZ', 'SUBS JUAN PEREZ'],
      ['SGOS ANA RUIZ', 'SGOS ANA RUIZ'],
      ['PC-3', 'CBOP LUIS MORA']
    ]
    expect(ajustarMapeo({ nombre: 0, responsable: 1 }, datos)).toEqual({ responsable: 1 })
    expect(ajustarMapeo({ nombre: 0, responsable: 1 }, [['PC-1', 'SUBS JUAN PEREZ']])).toEqual({
      nombre: 0,
      responsable: 1
    })
  })
})
