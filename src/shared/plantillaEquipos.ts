import { revisarCedula } from './cedula'
import {
  normalizarCodigo,
  normalizarMac,
  normalizarSerie,
  normalizarTitulo,
  SIN_CODIGO
} from './inventario'
import type { CustodioNuevo, FichaEquipoDatos } from './tipos'

// Plantilla de equipos del HelpDesk (panel de equipos, paso 3, 2026-11-16). En vez de entender
// cualquier Excel de los repartos (que trae muchos errores), la app entrega su propia plantilla con
// columnas fijas y listas desplegables, y solo acepta esa: "ellos se adaptan a nosotros". Si una
// fila tiene un error, no se carga nada hasta corregirlo.

export const TIPOS_EQUIPO = ['ESCRITORIO', 'LAPTOP', 'TODO EN UNO', 'SERVIDOR', 'IMPRESORA', 'OTRO']
export const PROPIEDADES = ['INSTITUCIONAL', 'PERSONAL']
// Conexion y Directorio Activo (043)
export const CONEXIONES = ['CABLE', 'WIFI', 'SIN RED']
export const DIRECTORIO_ACTIVO = ['AGREGADO', 'PENDIENTE']

export type ClavePlantilla =
  | 'codigo'
  | 'serial'
  | 'nombre'
  | 'tipo'
  | 'propiedad'
  | 'marca'
  | 'modelo'
  | 'procesador'
  | 'memoria'
  | 'almacenamiento'
  | 'sistema'
  | 'ip'
  | 'mac'
  | 'conexion'
  | 'directorioActivo'
  | 'usuario'
  | 'correo'
  | 'reparto'
  | 'directoria'
  | 'seccion'
  | 'cedula'
  | 'custodio'
  | 'lugar'

// Las columnas, en este orden. ayuda: la nota de la celda del titulo en el Excel.
export const COLUMNAS_PLANTILLA: {
  clave: ClavePlantilla
  titulo: string
  ancho: number
  ayuda: string
}[] = [
  {
    clave: 'codigo',
    titulo: 'CÓDIGO DEL BIEN',
    ancho: 18,
    ayuda: 'El del sticker. Si no tiene, déjelo vacío y escriba la serie.'
  },
  {
    clave: 'serial',
    titulo: 'SERIE',
    ancho: 18,
    ayuda: 'Número de serie, si se ve. El código TIC lo pone el sistema.'
  },
  {
    clave: 'nombre',
    titulo: 'NOMBRE DEL DISPOSITIVO',
    ancho: 22,
    ayuda: 'Como se ve en la red, por ejemplo PC-FINANZAS-01.'
  },
  { clave: 'tipo', titulo: 'TIPO', ancho: 14, ayuda: 'Elija de la lista.' },
  {
    clave: 'propiedad',
    titulo: 'PROPIEDAD',
    ancho: 15,
    ayuda: 'INSTITUCIONAL o PERSONAL (equipo propio). Vacío es INSTITUCIONAL.'
  },
  { clave: 'marca', titulo: 'MARCA', ancho: 12, ayuda: '' },
  { clave: 'modelo', titulo: 'MODELO', ancho: 16, ayuda: '' },
  { clave: 'procesador', titulo: 'PROCESADOR', ancho: 18, ayuda: '' },
  { clave: 'memoria', titulo: 'RAM', ancho: 8, ayuda: 'Por ejemplo 8 GB.' },
  { clave: 'almacenamiento', titulo: 'DISCO', ancho: 10, ayuda: 'Por ejemplo 500 GB.' },
  { clave: 'sistema', titulo: 'SISTEMA OPERATIVO', ancho: 18, ayuda: '' },
  { clave: 'ip', titulo: 'IP', ancho: 14, ayuda: 'Por ejemplo 10.160.10.25.' },
  { clave: 'mac', titulo: 'MAC', ancho: 18, ayuda: 'Por ejemplo 10:7C:61:4E:FA:8C.' },
  { clave: 'conexion', titulo: 'CONEXIÓN', ancho: 11, ayuda: 'CABLE, WIFI o SIN RED.' },
  {
    clave: 'directorioActivo',
    titulo: 'DOMINIO',
    ancho: 13,
    ayuda:
      'AGREGADO si el PC ya está unido al dominio de la institución (Directorio Activo); PENDIENTE si todavía no. Si no lo sabe, déjelo vacío.'
  },
  {
    clave: 'usuario',
    titulo: 'USUARIO',
    ancho: 14,
    ayuda: 'Con el que se entra a Windows en ese equipo.'
  },
  {
    clave: 'correo',
    titulo: 'CORREO INSTITUCIONAL',
    ancho: 24,
    ayuda: 'Correo institucional de quien usa el equipo.'
  },
  { clave: 'reparto', titulo: 'REPARTO', ancho: 14, ayuda: 'Obligatorio. Elija de la lista.' },
  { clave: 'directoria', titulo: 'DIRECTORÍA', ancho: 13, ayuda: 'Elija de la lista.' },
  {
    clave: 'seccion',
    titulo: 'SECCIÓN',
    ancho: 13,
    ayuda: 'Una sección de esa directoría (hoja Listas).'
  },
  {
    clave: 'cedula',
    titulo: 'CÉDULA DEL CUSTODIO',
    ancho: 14,
    ayuda:
      'Custodio: llene SOLO UNA de las 3 últimas columnas. Aquí, la cédula de una persona del escalafón.'
  },
  {
    clave: 'custodio',
    titulo: 'CUSTODIO SIN CÉDULA',
    ancho: 26,
    ayuda: 'Grado y nombres de una persona que no está en el escalafón.'
  },
  {
    clave: 'lugar',
    titulo: 'LUGAR',
    ancho: 18,
    ayuda: 'Si el custodio es un lugar (por ejemplo BODEGA TICS). Elija de la lista.'
  }
]

// La plantilla de "Cargar parque informatico" (2026-12-07): el reparto se elige en la pantalla, y los
// titulos son los que la carga reconoce sola (inventario.ts). Solo hace falta un dato que identifique
// al equipo; el responsable puede quedar vacio.
export const IDENTIFICAN_EQUIPO: ClavePlantilla[] = ['codigo', 'serial', 'nombre', 'ip', 'mac']
const CAMBIOS_PARQUE: Partial<Record<ClavePlantilla, { titulo?: string; ayuda: string }>> = {
  codigo: { ayuda: 'El del sticker de bodega. Si no tiene, déjelo vacío.' },
  nombre: {
    titulo: 'NOMBRE DEL EQUIPO',
    ayuda: 'Como se ve en la red, por ejemplo PC-FINANZAS-01.'
  },
  usuario: {
    titulo: 'USUARIO DE WINDOWS',
    ayuda: 'Con el que se entra a Windows en ese equipo, por ejemplo jperez.'
  },
  almacenamiento: { ayuda: 'Tipo y tamaño, por ejemplo SSD 512 GB o HDD 1 TB.' },
  directoria: { ayuda: 'Elija de la lista. Si no está, puede escribirla.' },
  cedula: {
    titulo: 'TAG (CÉDULA)',
    ayuda:
      'La cédula de quien usa el equipo, 10 cifras. Es el mismo TAG de OCS y vincula el equipo con la persona del escalafón.'
  },
  custodio: {
    titulo: 'RESPONSABLE',
    ayuda: 'Grado y nombres. Solo si no tiene la cédula.'
  }
}
// Por prioridad: quien lo usa, el bien de bodega, la
// cuenta de Windows con el dominio y al final los datos del PC
const ORDEN_PARQUE: ClavePlantilla[] = [
  'cedula',
  'custodio',
  'directoria',
  'seccion',
  'correo',
  'codigo',
  'propiedad',
  'usuario',
  'directorioActivo',
  'nombre',
  'tipo',
  'marca',
  'modelo',
  'serial',
  'procesador',
  'memoria',
  'almacenamiento',
  'sistema',
  'ip',
  'mac',
  'conexion'
]
export const COLUMNAS_PARQUE = ORDEN_PARQUE.map((clave) => ({
  ...COLUMNAS_PLANTILLA.find((c) => c.clave === clave)!,
  ...CAMBIOS_PARQUE[clave]
}))

// La fila de titulos es la de la plantilla si tiene exactamente estos titulos, en este orden
export const TITULOS_PLANTILLA = COLUMNAS_PLANTILLA.map((c) => normalizarTitulo(c.titulo))

export function esTituloDePlantilla(fila: string[]): boolean {
  const t = fila.map(normalizarTitulo)
  return TITULOS_PLANTILLA.every((titulo, i) => t[i] === titulo)
}

// Lo que la revision necesita saber de la base
export interface CatalogosPlantilla {
  repartos: { id: number; nombre: string }[]
  directorias: { id: number; nombre: string; secciones: { id: number; nombre: string }[] }[]
  ubicaciones: { id: number; nombre: string }[]
  // Cedulas del escalafon
  cedulas: Set<string>
  // Codigos y series que ya tienen otros equipos
  codigos: Set<string>
  series: Set<string>
}

export interface FilaPlantilla {
  // Numero de fila como la ve el usuario en Excel
  fila: number
  ficha: FichaEquipoDatos
  custodio: CustodioNuevo
  // Para la vista previa
  reparto: string
  custodioTexto: string
}

export interface ErrorPlantilla {
  fila: number
  motivo: string
}

function ipValida(ip: string): boolean {
  const octetos = ip.split('.')
  return (
    octetos.length === 4 &&
    octetos.every(
      (octeto) =>
        octeto.length > 0 &&
        octeto.length <= 3 &&
        [...octeto].every((caracter) => caracter >= '0' && caracter <= '9') &&
        Number(octeto) <= 255
    )
  )
}

function correoValido(correo: string): boolean {
  const arroba = correo.indexOf('@')
  if (arroba <= 0 || arroba !== correo.lastIndexOf('@')) return false
  if ([...correo].some((caracter) => /\s/.test(caracter))) return false
  const punto = correo.indexOf('.', arroba + 1)
  return punto > arroba + 1 && punto < correo.length - 1
}

const porNombre = <T extends { nombre: string }>(lista: T[], valor: string): T | undefined => {
  const n = normalizarTitulo(valor)
  return lista.find((x) => normalizarTitulo(x.nombre) === n)
}

// Revisa todas las filas de debajo de los titulos. Una fila vacia se salta. Cada error dice la fila
// y que corregir; una fila con varios errores los dice todos juntos.
export function revisarPlantilla(
  datos: string[][],
  primeraFila: number,
  cat: CatalogosPlantilla
): { validas: FilaPlantilla[]; errores: ErrorPlantilla[] } {
  const validas: FilaPlantilla[] = []
  const errores: ErrorPlantilla[] = []
  // Para no repetir un codigo o una serie dentro del mismo archivo: en que fila aparecio primero
  const codigosArchivo = new Map<string, number>()
  const seriesArchivo = new Map<string, number>()

  datos.forEach((celdas, i) => {
    const fila = primeraFila + i
    const v = Object.fromEntries(
      COLUMNAS_PLANTILLA.map((c, j) => [
        c.clave,
        String(celdas[j] ?? '')
          .trim()
          .replace(/\s+/g, ' ')
      ])
    ) as Record<ClavePlantilla, string>
    if (Object.values(v).every((x) => !x)) return

    const problemas: string[] = []

    // Codigo del bien y serie
    let codigo = v.codigo ? normalizarCodigo(v.codigo) : ''
    if (codigo && SIN_CODIGO.test(codigo)) {
      problemas.push(
        `"${v.codigo}" no es un código del bien: deje la celda vacía y escriba la serie`
      )
      codigo = ''
    } else if (codigo.length > 30) {
      problemas.push('el código del bien es muy largo (máximo 30)')
    }
    let serie = ''
    if (v.serial) {
      serie = normalizarSerie(v.serial) ?? ''
      if (!serie) problemas.push(`"${v.serial}" no es una serie: deje la celda vacía`)
    }
    // Desde la 043 no hace falta el codigo del bien ni la serie: el sistema pone el codigo TIC
    if (codigo) {
      if (cat.codigos.has(codigo)) problemas.push(`el código ${codigo} ya está en el panel`)
      else if (codigosArchivo.has(codigo))
        problemas.push(
          `el código ${codigo} se repite (ya está en la fila ${codigosArchivo.get(codigo)})`
        )
      else codigosArchivo.set(codigo, fila)
    }
    if (serie) {
      if (cat.series.has(serie)) problemas.push(`la serie ${serie} ya está en el panel`)
      else if (seriesArchivo.has(serie))
        problemas.push(
          `la serie ${serie} se repite (ya está en la fila ${seriesArchivo.get(serie)})`
        )
      else seriesArchivo.set(serie, fila)
    }

    // Listas
    const tipo = v.tipo.toUpperCase()
    if (tipo && !TIPOS_EQUIPO.includes(tipo)) {
      problemas.push(`el tipo "${v.tipo}" no es de la lista (${TIPOS_EQUIPO.join(', ')})`)
    }
    const propiedad = v.propiedad.toUpperCase() || 'INSTITUCIONAL'
    if (!PROPIEDADES.includes(propiedad)) {
      problemas.push(`la propiedad "${v.propiedad}" debe ser INSTITUCIONAL o PERSONAL`)
    }

    // Red y correo
    let mac = ''
    if (v.mac) {
      mac = normalizarMac(v.mac) ?? ''
      if (!mac) problemas.push(`la MAC "${v.mac}" no es válida`)
    }
    if (v.ip && !ipValida(v.ip)) problemas.push(`la IP "${v.ip}" no es válida`)
    const conexion = v.conexion.toUpperCase().replace('WI-FI', 'WIFI')
    if (conexion && !CONEXIONES.includes(conexion)) {
      problemas.push(`la conexión "${v.conexion}" debe ser ${CONEXIONES.join(', ')}`)
    }
    const directorioActivo = v.directorioActivo.toUpperCase()
    if (directorioActivo && !DIRECTORIO_ACTIVO.includes(directorioActivo)) {
      problemas.push(`el dominio "${v.directorioActivo}" debe ser AGREGADO o PENDIENTE`)
    }
    const correo = v.correo.toLowerCase()
    if (correo && !correoValido(correo)) problemas.push(`el correo "${v.correo}" no es válido`)

    // Donde esta
    const reparto = v.reparto ? porNombre(cat.repartos, v.reparto) : undefined
    if (!v.reparto) problemas.push('falta el reparto')
    else if (!reparto) problemas.push(`el reparto "${v.reparto}" no es de la lista`)
    const directoria = v.directoria ? porNombre(cat.directorias, v.directoria) : undefined
    if (v.directoria && !directoria)
      problemas.push(`la directoría "${v.directoria}" no es de la lista`)
    let seccionId: number | null = null
    if (v.seccion) {
      if (!v.directoria) problemas.push('la sección necesita su directoría')
      else if (directoria) {
        const s = porNombre(directoria.secciones, v.seccion)
        if (s) seccionId = s.id
        else problemas.push(`la sección "${v.seccion}" no es de la directoría ${directoria.nombre}`)
      }
    }

    // Custodio: una sola de las 3 columnas
    let custodio: CustodioNuevo | null = null
    let custodioTexto = ''
    const llenas = [v.cedula, v.custodio, v.lugar].filter(Boolean).length
    if (llenas !== 1) {
      problemas.push(
        llenas === 0
          ? 'falta el custodio: llene la cédula, el custodio sin cédula o el lugar'
          : 'el custodio va en una sola columna: cédula, custodio sin cédula o lugar'
      )
    } else if (v.cedula) {
      // Excel quita el cero de adelante a las cedulas guardadas como numero
      const cedula = /^\d{9}$/.test(v.cedula) ? `0${v.cedula}` : v.cedula
      const revision = revisarCedula(cedula)
      if (!revision.valida) problemas.push(`la cédula ${v.cedula} no es válida: ${revision.motivo}`)
      else if (!cat.cedulas.has(cedula))
        problemas.push(
          `la cédula ${cedula} no consta en el escalafón: escriba el nombre en CUSTODIO SIN CÉDULA`
        )
      else {
        custodio = { cedula }
        custodioTexto = `C.I. ${cedula}`
      }
    } else if (v.custodio) {
      if (v.custodio.length > 150)
        problemas.push('el custodio sin cédula es muy largo (máximo 150)')
      else {
        custodio = { nombre: v.custodio.toUpperCase(), repartoId: reparto?.id ?? null }
        custodioTexto = v.custodio.toUpperCase()
      }
    } else {
      const lugar = porNombre(cat.ubicaciones, v.lugar)
      if (!lugar) problemas.push(`el lugar "${v.lugar}" no es de la lista`)
      else {
        custodio = { ubicacionId: lugar.id }
        custodioTexto = lugar.nombre
      }
    }

    if (problemas.length > 0 || !custodio || !reparto) {
      errores.push({ fila, motivo: problemas.join('; ') })
      return
    }
    validas.push({
      fila,
      custodio,
      custodioTexto,
      reparto: reparto.nombre,
      ficha: {
        codigo,
        serial: serie,
        nombre: v.nombre.toUpperCase(),
        usuario: v.usuario,
        correo,
        tipo,
        propiedad: propiedad as FichaEquipoDatos['propiedad'],
        marca: v.marca.toUpperCase(),
        modelo: v.modelo,
        mac,
        conexion,
        directorioActivo,
        ip: v.ip,
        almacenamiento: v.almacenamiento,
        memoria: v.memoria,
        procesador: v.procesador,
        sistema: v.sistema,
        repartoId: reparto.id,
        directoriaId: directoria?.id ?? null,
        seccionId
      }
    })
  })
  return { validas, errores }
}
