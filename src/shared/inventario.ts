// Lectura del inventario de equipos (Control de equipos, migraciones 033 y 035).
// Desde la 035 el Excel puede llegar de cualquier forma: OCS
// Inventory, la matriz del COSIBER, la de activos de informacion o una hecha a mano, cada una con
// sus propios titulos. Por eso:
// - Se busca sola la fila de titulos (en cualquier hoja) y se sugiere a que dato va cada columna.
// - El administrador revisa y corrige esa relacion en la pantalla; se guarda como un "formato" con
//   nombre y la proxima vez que llegue un archivo con esos titulos se usa sola.
// - Un equipo se reconoce con lo que traiga: el codigo del bien (sticker), si no el numero de serie,
//   si no la MAC, si no el nombre del equipo y si no la IP. Ya no hace falta el codigo del bien.
// - La cedula del responsable puede venir en una columna propia (el TAG de OCS): asi se une con el
//   escalafon sin adivinar por el nombre.
// - El usuario de Windows (USERID de OCS) es un dato del equipo y nunca su responsable (071).
// - Las columnas que no se relacionan se guardan como "otros datos" del equipo: no se pierde nada.

import { revisarCedula } from './cedula'

export type DatoEquipo =
  | 'codigo'
  | 'serial'
  | 'mac'
  | 'nombre'
  | 'tag'
  | 'cedula'
  | 'responsable'
  | 'usuario'
  | 'correo'
  | 'tipo'
  | 'propiedad'
  | 'marca'
  | 'modelo'
  | 'procesador'
  | 'memoria'
  | 'almacenamiento'
  | 'sistema'
  | 'ip'
  | 'conexion'
  | 'directorioActivo'
  | 'ubicacion'
  | 'area'

// Los datos que se pueden relacionar, en el orden en que se muestran, con su nombre para la pantalla.
// Los cuatro primeros sirven para reconocer el equipo.
export const DATOS_EQUIPO: { dato: DatoEquipo; etiqueta: string }[] = [
  { dato: 'codigo', etiqueta: 'Código del bien (sticker)' },
  { dato: 'serial', etiqueta: 'Número de serie' },
  { dato: 'mac', etiqueta: 'MAC' },
  { dato: 'nombre', etiqueta: 'Nombre del equipo' },
  { dato: 'tag', etiqueta: 'TAG de OCS (cédula de quien lo usa)' },
  { dato: 'cedula', etiqueta: 'Cédula del responsable' },
  { dato: 'responsable', etiqueta: 'Responsable (nombre)' },
  { dato: 'usuario', etiqueta: 'Usuario de Windows' },
  { dato: 'correo', etiqueta: 'Correo institucional' },
  { dato: 'tipo', etiqueta: 'Tipo de equipo' },
  { dato: 'propiedad', etiqueta: 'Propiedad (institucional o personal)' },
  { dato: 'marca', etiqueta: 'Marca' },
  { dato: 'modelo', etiqueta: 'Modelo' },
  { dato: 'procesador', etiqueta: 'Procesador' },
  { dato: 'memoria', etiqueta: 'Memoria RAM' },
  { dato: 'almacenamiento', etiqueta: 'Disco' },
  { dato: 'sistema', etiqueta: 'Sistema operativo' },
  { dato: 'ip', etiqueta: 'IP' },
  { dato: 'conexion', etiqueta: 'Conexión (cable, wifi o sin red)' },
  { dato: 'directorioActivo', etiqueta: 'Dominio (AGREGADO o PENDIENTE)' },
  { dato: 'ubicacion', etiqueta: 'Ubicación' },
  { dato: 'area', etiqueta: 'Área' }
]

// Los datos que reconocen a un equipo, en orden de confianza. La IP va al final: puede cambiar, pero
// en los inventarios hechos a mano a veces es lo unico que hay (solo vale dentro del mismo reparto).
export const IDENTIFICADORES: DatoEquipo[] = ['codigo', 'serial', 'mac', 'nombre', 'ip']

// A que columna del archivo (su numero, desde 0) va cada dato
export type MapeoInventario = Partial<Record<DatoEquipo, number>>

export interface FilaInventario {
  // La fila del archivo, como la ve el usuario
  fila: number
  codigo: string | null
  serial: string | null
  mac: string | null
  nombre: string | null
  // El TAG de OCS con forma de cedula (10 cifras); null si no la tiene
  tag: string | null
  // La cedula del responsable: la de su columna o, si no viene, la del TAG
  cedula: string | null
  // El responsable como viene en el archivo ("SUBS CARLOS TOAPANTA")
  responsable: string | null
  usuario: string | null
  correo: string | null
  tipo: string | null
  propiedad: 'INSTITUCIONAL' | 'PERSONAL' | null
  marca: string | null
  modelo: string | null
  procesador: string | null
  memoria: string | null
  almacenamiento: string | null
  sistema: string | null
  ip: string | null
  conexion: 'CABLE' | 'WIFI' | 'SIN RED' | null
  directorioActivo: 'AGREGADO' | 'PENDIENTE' | null
  ubicacion: string | null
  area: string | null
  // Las columnas que no se relacionaron: {"titulo": "valor"}; null si no hay
  otros: Record<string, string> | null
}

export interface ErrorFilaInventario {
  fila: number
  // Como se reconoce el equipo en el archivo (codigo, serie, MAC o nombre), o vacio
  equipo: string
  motivo: string
}

const sinTildes = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '')

// Un titulo sin tildes, espacios ni signos, en MAYUSCULAS: "Numero de serie" queda "NUMERODESERIE"
export const normalizarTitulo = (texto: string): string =>
  sinTildes(String(texto ?? ''))
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')

// Titulos conocidos, ya normalizados: los de la plantilla de activos, los de OCS Inventory (en
// espanol y los nombres internos de sus columnas) y los mas comunes hechos a mano. El orden importa:
// "DIRECCION IP" es la IP y no la ubicacion, por eso la IP se revisa antes.
const TITULOS: [DatoEquipo, string[]][] = [
  [
    'codigo',
    [
      'IDEQUIPO',
      'CODIGO',
      'CODIGODELBIEN',
      'CODIGOEQUIPO',
      'IDBIEN',
      'CODIGOBIEN',
      'STICKER',
      'ACTIVO',
      'BIEN'
    ]
  ],
  [
    'serial',
    ['SERIAL', 'SERIE', 'NUMERODESERIE', 'NSERIE', 'NOSERIE', 'NRODESERIE', 'NROSERIE', 'SSN', 'SN']
  ],
  ['mac', ['MAC', 'DIRECCIONMAC', 'MACADDR', 'MACADDRESS']],
  ['ip', ['IP', 'DIRECCIONIP', 'IPADDR', 'IPADDRESS']],
  ['cedula', ['CEDULA', 'CI', 'CEDULADEIDENTIDAD', 'NUMERODECEDULA', 'CEDULARESPONSABLE']],
  ['tag', ['TAG', 'TAGOCS', 'TAGCEDULA', 'ETIQUETA', 'ACCOUNTINFOTAG']],
  [
    'nombre',
    [
      'NOMBRE',
      'NOMBREDELEQUIPO',
      'NOMBREEQUIPO',
      'HOSTNAME',
      'NAME',
      'EQUIPO',
      'NOMBREDEEQUIPO',
      'COMPUTER',
      'COMPUTERNAME',
      'COMPUTADOR',
      'COMPUTADORA'
    ]
  ],
  ['sistema', ['SISTEMAOPERATIVO', 'SO', 'OS', 'OSNAME', 'SISTEMA', 'OPERATINGSYSTEM']],
  [
    'almacenamiento',
    ['ALMACENAMIENTO', 'DISCO', 'DISCODURO', 'HDD', 'DISK', 'CAPACIDADDISCO', 'DISKSIZE']
  ],
  ['procesador', ['PROCESADOR', 'CPU', 'PROCESSORT', 'TIPODEPROCESADOR']],
  ['memoria', ['MEMORIA', 'RAM', 'MEMORY', 'MEMORIARAM', 'RAMMB', 'MEMORIAMB']],
  ['marca', ['MARCA', 'FABRICANTE', 'SMANUFACTURER', 'MANUFACTURER']],
  ['modelo', ['MODELO', 'SMODEL', 'MODEL']],
  ['ubicacion', ['UBICACION', 'DIRECTORIA', 'DIRECCION', 'REPARTO', 'EDIFICIO']],
  ['area', ['AREAASIGNADA', 'AREA', 'SECCION', 'DEPARTAMENTO', 'OFICINA']],
  ['responsable', ['RESPONSABLE', 'CUSTODIO', 'ASIGNADOA', 'NOMBRERESPONSABLE']],
  // "USUARIO" en una matriz hecha a mano suele ser la persona: lo decide ajustarMapeo con los valores
  ['usuario', ['USERID', 'USER', 'USERNAME', 'USUARIO', 'USUARIOWINDOWS', 'USUARIODEWINDOWS']],
  ['correo', ['CORREO', 'CORREOELECTRONICO', 'CORREOINSTITUCIONAL', 'EMAIL', 'MAIL']],
  ['tipo', ['TIPO', 'TIPODEEQUIPO', 'TIPOEQUIPO']],
  ['propiedad', ['PROPIEDAD']],
  ['conexion', ['CONEXION', 'TIPODECONEXION']],
  ['directorioActivo', ['DIRECTORIOACTIVO', 'ACTIVEDIRECTORY', 'DOMINIO']]
]

// La velocidad del procesador ("CPU (MHz)" en OCS) no es su modelo
const NO_ES_DATO = /[MG]HZ/

// Si el titulo no es uno conocido, se busca una palabra clave dentro de el ("Serie PC", "Codigo
// Bien Inventario", "Cedula Custodio"). La IP no: "TIPO" tiene "IP" adentro.
const PALABRAS: [DatoEquipo, RegExp][] = [
  ['cedula', /CEDULA/],
  ['tag', /TAG$/],
  ['codigo', /CODIGO|STICKER/],
  ['serial', /SERIE|SERIAL/],
  ['mac', /^MAC|MAC$|DIRECCIONMAC/],
  ['ip', /(?:^IP|DIRECCIONIP)/],
  ['sistema', /SISTEMAOPERATIVO|WINDOWS/],
  ['procesador', /PROCESADOR|CPU/],
  ['memoria', /(?:MEMORIA|RAM$)/],
  ['almacenamiento', /DISCO|ALMACENAMIENTO/],
  ['nombre', /HOSTNAME|NOMBREDELEQUIPO|NOMBREEQUIPO|NOMBREPC/],
  ['marca', /MARCA|FABRICANTE/],
  ['modelo', /MODELO/],
  ['ubicacion', /UBICACION|DIRECTORIA/],
  ['area', /AREA|SECCION|DEPARTAMENTO/],
  ['responsable', /RESPONSABLE|CUSTODIO/],
  ['usuario', /USUARIO/],
  ['correo', /CORREO|EMAIL/]
]

// El dato que corresponde a un titulo, o null si no se reconoce
export function datoDeTitulo(texto: string): DatoEquipo | null {
  const t = normalizarTitulo(texto)
  if (!t || NO_ES_DATO.test(t)) return null
  return (
    TITULOS.find(([, nombres]) => nombres.includes(t))?.[0] ??
    PALABRAS.find(([, palabra]) => palabra.test(t))?.[0] ??
    null
  )
}

// Sugiere a que dato va cada columna. Si un dato aparece en dos columnas (celdas unidas o titulos
// repetidos), vale la primera.
export function sugerirMapeo(titulos: string[]): MapeoInventario {
  const mapeo: MapeoInventario = {}
  titulos.forEach((texto, i) => {
    const dato = datoDeTitulo(texto)
    if (dato && mapeo[dato] === undefined) mapeo[dato] = i
  })
  return mapeo
}

// Un formato guardado: a que titulo va cada dato ({"serial": "NUMERODESERIE"})
export interface FormatoInventario {
  nombre: string
  mapeo: Partial<Record<DatoEquipo, string>>
}

// El mapeo de un formato guardado para estos titulos, si todos sus titulos estan en el archivo. Si
// sirven varios, el que relaciona mas datos.
export function aplicarFormato(
  titulos: string[],
  formatos: FormatoInventario[]
): { formato: string; mapeo: MapeoInventario } | null {
  const normalizados = titulos.map(normalizarTitulo)
  let mejor: { formato: string; mapeo: MapeoInventario; cuantos: number } | null = null
  for (const f of formatos) {
    const pares = Object.entries(f.mapeo) as [DatoEquipo, string][]
    if (pares.length === 0) continue
    const mapeo: MapeoInventario = {}
    const sirve = pares.every(([dato, titulo]) => {
      const i = normalizados.indexOf(titulo)
      if (i < 0) return false
      mapeo[dato] = i
      return true
    })
    if (sirve && (!mejor || pares.length > mejor.cuantos)) {
      mejor = { formato: f.nombre, mapeo, cuantos: pares.length }
    }
  }
  return mejor && { formato: mejor.formato, mapeo: mejor.mapeo }
}

// El mapeo como se guarda en un formato: por titulo y no por numero de columna, asi sirve aunque
// las columnas cambien de orden
export function formatoDeMapeo(
  titulos: string[],
  mapeo: MapeoInventario
): Partial<Record<DatoEquipo, string>> {
  const r: Partial<Record<DatoEquipo, string>> = {}
  for (const [dato, i] of Object.entries(mapeo) as [DatoEquipo, number][]) {
    const t = normalizarTitulo(titulos[i] ?? '')
    if (t) r[dato] = t
  }
  return r
}

// Que le falta a un mapeo para poder cargar: al menos un dato que reconozca al equipo, y cada
// columna para un solo dato. null si esta bien.
export function problemaDeMapeo(mapeo: MapeoInventario, columnas: number): string | null {
  const usadas = Object.values(mapeo).filter((i): i is number => i !== undefined)
  if (usadas.some((i) => !Number.isInteger(i) || i < 0 || i >= columnas)) {
    return 'Hay una columna que no existe en el archivo.'
  }
  if (new Set(usadas).size !== usadas.length) return 'Una columna está elegida para dos datos.'
  if (!IDENTIFICADORES.some((d) => mapeo[d] !== undefined)) {
    return 'Elija al menos una columna para reconocer el equipo: código del bien, número de serie, MAC, nombre del equipo o IP.'
  }
  return null
}

// Cuantas filas de arriba de cada hoja se revisan buscando los titulos
export const FILAS_PARA_TITULOS = 30

// Busca la fila de titulos en las hojas del archivo: la que mas titulos conocidos tenga y, si
// empatan, la que mas celdas con texto tenga. Necesita al menos 2 celdas con texto.
export function elegirTitulos(
  hojas: string[][][]
): { hoja: number; fila: number; titulos: string[] } | null {
  let mejor: { hoja: number; fila: number; puntos: number } | null = null
  hojas.forEach((filas, h) => {
    filas.slice(0, FILAS_PARA_TITULOS).forEach((fila, f) => {
      const textos = fila.filter((v) => /[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(String(v ?? '')))
      if (textos.length < 2) return
      const conocidos = new Set(fila.map(datoDeTitulo).filter(Boolean)).size
      const puntos = conocidos * 100 + textos.length
      if (!mejor || puntos > mejor.puntos) mejor = { hoja: h, fila: f, puntos }
    })
  })
  const elegida = mejor as { hoja: number; fila: number } | null
  if (!elegida) return null
  const titulos = hojas[elegida.hoja][elegida.fila].map((v) => String(v ?? '').trim())
  return { hoja: elegida.hoja, fila: elegida.fila, titulos }
}

const limpio = (valor: string | undefined, maximo: number): string | null => {
  const t = String(valor ?? '')
    .trim()
    .replace(/\s+/g, ' ')
  return t ? t.slice(0, maximo) : null
}

// El codigo como lo guarda la base (igual que tickets.equipo_codigo, migracion 022): en MAYUSCULAS,
// con un solo espacio. Un numero largo que Excel dejo como "34417185.0" vuelve a sus cifras.
export function normalizarCodigo(valor: string): string {
  let t = valor.trim().replace(/\s+/g, ' ').toUpperCase()
  if (/^\d+[.,]0+$/.test(t)) t = t.replace(/[.,]0+$/, '')
  return t
}

// Lo que se escribe en la columna del codigo cuando el equipo no tiene sticker ("S/N", "N/A",
// "EQ. NUEVO", "PERSONAL"...). No es un codigo: si se tomara, todos esos equipos serian uno solo.
export const SIN_CODIGO =
  /^(S\/?N|SN|N\/?A|NA|NO|NO TIENE|NO APLICA|SIN|NINGUNO|NINGUNA|SIN CODIGO|SIN CÓDIGO|EQ\.? NUEVO|NUEVO|PERSONAL|-+|\.+|X+|0+)$/

// Lo que ponen los fabricantes cuando no grabaron el numero de serie (muy comun en equipos viejos
// y clones). No es una serie: el equipo queda con "serie no disponible".
const SIN_SERIE =
  /^(PERSONAL|S\/?N|SN|N\/?A|NA|NONE|NINGUNO|0+|-+|\.+|X+|DEFAULT STRING|TO BE FILLED BY O\.?E\.?M\.?|SYSTEM SERIAL NUMBER|CHASSIS SERIAL NUMBER|SERIAL NUMBER|NOT SPECIFIED|NOT APPLICABLE|INVALID|123456789|1234567890|O\.?E\.?M\.?)$/

// La MAC con dos puntos y en MAYUSCULAS ("10-7c-61-4e-fa-8c" queda "10:7C:61:4E:FA:8C"), asi la
// misma MAC escrita de dos formas es una sola. Si vienen varias, la primera. Corrige los errores de
// tipeo mas comunes de los inventarios a mano: la letra O por el cero y la S por el 5.
export function normalizarMac(valor: string): string | null {
  const partes = String(valor ?? '')
    .toUpperCase()
    .split(/[\s;/|]+/)
  for (const parte of partes) {
    // Solo si tiene forma de MAC (seis grupos o doce cifras), no una IP ni una palabra
    const forma =
      /^[0-9A-Z]{1,2}([-:.,]+[0-9A-Z]{1,2}){5}$/.test(parte) || /^[0-9A-FOS]{12}$/.test(parte)
    if (!forma) continue
    const hex = parte
      .replace(/O/g, '0')
      .replace(/S/g, '5')
      .replace(/[-:.,]/g, '')
    if (!/^[0-9A-F]{12}$/.test(hex) || /^0+$/.test(hex) || /^F+$/.test(hex)) continue
    return hex.match(/../g)!.join(':')
  }
  return null
}

// Lo mismo en la marca y el modelo: OCS los trae asi de los equipos que no los tienen grabados
const SIN_MARCA =
  /^(TO BE FILLED BY O\.?E\.?M\.?|DEFAULT STRING|SYSTEM MANUFACTURER|SYSTEM PRODUCT NAME|NOT SPECIFIED|O\.?E\.?M\.?|N\/?A|NONE|NO|NO TIENE|SIN MARCA|SIN MODELO|-+)$/i

const marcaOModelo = (valor: string, maximo: number): string | null => {
  const t = limpio(valor, maximo)
  return t && !SIN_MARCA.test(t) ? t : null
}

// El TAG de OCS es la cedula de quien usa el equipo. Solo cifras; Excel le quita el cero de adelante
// o le agrega ".0". null si no quedan 10 cifras.
export function normalizarTag(valor: string): string | null {
  const cifras = valor
    .trim()
    .replace(/[.,]0+$/, '')
    .replace(/\D/g, '')
  const t = cifras.length === 9 ? `0${cifras}` : cifras
  return /^\d{10}$/.test(t) ? t : null
}

// Lo que a veces viene como responsable y no es una persona: la marca o la cuenta de fabrica
const NO_ES_PERSONA =
  /^(HP|LENOVO|DELL|ASUS|ACER|ADMIN|ADMINISTRADOR|ADMINISTRATOR|USER|USUARIO|INVITADO|GUEST|SOPORTE|TICS?|SISTEMAS|PC|EQUIPO|S\/?N|N\/?A|NINGUNO|-+|\.+|X+|0+)$/
// Una nota en vez de una persona ("SIN USO, SIN SECRETARIA ACTUAL", "SIN USUARIO ACTUAL (ANT TCRN.
// PABLO PICO)", "VACANTE"): no se busca en el escalafon y se guarda como nota en los otros datos (085)
const NOTA_SIN_PERSONA = /^(SIN|NO TIENE|NO HAY|VACANTE|DISPONIBLE|LIBRE|DESOCUPAD[OA])(\s|,|$)/

// OCS trae la RAM y el disco en MB y sin unidad ("8192"). Un numero chico no se toca: no se sabe que es.
const conUnidad = (valor: string | null, minimo: number): string | null => {
  if (!valor || !/^\d+([.,]0+)?$/.test(valor)) return valor
  const mb = parseInt(valor, 10)
  if (mb < minimo) return valor
  return mb < 1024 ? `${mb} MB` : `${Math.round(mb / 1024)} GB`
}

// Un valor de lista escrito de varias formas; null si no es ninguna
function deLista<T extends string>(valor: string, opciones: [T, RegExp][]): T | null {
  const t = normalizarTitulo(valor)
  return opciones.find(([, forma]) => forma.test(t))?.[0] ?? null
}
const PROPIEDADES: ['INSTITUCIONAL' | 'PERSONAL', RegExp][] = [
  ['INSTITUCIONAL', /^INSTITUCIONAL$/],
  ['PERSONAL', /^PERSONAL$/]
]
const CONEXIONES: ['CABLE' | 'WIFI' | 'SIN RED', RegExp][] = [
  ['CABLE', /^(CABLE|CABLEADA|ETHERNET|LAN)$/],
  ['WIFI', /^(WIFI|INALAMBRICA|WIRELESS|WLAN)$/],
  ['SIN RED', /^(SINRED|SINCONEXION|NINGUNA)$/]
]
const DIRECTORIO: ['AGREGADO' | 'PENDIENTE', RegExp][] = [
  // "Si Dominio FAE" / "No Dominio FAE" (inventario de COEDMA, 085)
  ['AGREGADO', /^(AGREGADO|SI|SIDOMINIO\w*)$/],
  ['PENDIENTE', /^(PENDIENTE|NO|NODOMINIO\w*)$/]
]

// Lo escrito en un buscador, si es una MAC: con separadores de cualquier tipo (aunque este
// incompleta) o las 12 cifras seguidas. Devuelve solo las cifras, o null si no es una MAC.
export function macBuscada(texto: string): string | null {
  const t = texto.trim().toUpperCase()
  const forma = /^[0-9A-F]{2}([-:.][0-9A-F]{2})+[-:.]?$/.test(t) || /^[0-9A-F]{12}$/.test(t)
  return forma ? t.replace(/[-:.]/g, '') : null
}

export function normalizarSerie(valor: string): string | null {
  const t = limpio(valor, 80)?.toUpperCase() ?? null
  return t && !SIN_SERIE.test(t) ? t : null
}

// Como se muestra un equipo: su codigo TIC (043) con el codigo del bien si lo tiene; sin codigo TIC
// (filas de un archivo), su codigo, si no la serie, la MAC, el nombre o la IP
// Donde esta el equipo ahora, "ETFA · DIRACE · TRANSPORTE" o el lugar si su custodio es un lugar.
// Es del equipo y puede cambiar: no reemplaza la directoria de la persona.
export const ubicacionDeEquipo = (e: {
  reparto?: string | null
  directoria: string | null
  seccion: string | null
  ubicacion: string | null
}): string | null =>
  [e.reparto, e.directoria, e.seccion, e.ubicacion].filter(Boolean).join(' · ') || null

// Usuario del equipo para mostrar (2026-12-01, pedido del ingeniero): el usuario de Windows si se
// registro; si no, el nombre del custodio, para que no salga en blanco. Solo se muestra: lo
// guardado no cambia (el campo del formulario sigue vacio hasta que alguien lo escriba).
export const usuarioDeEquipo = (e: {
  usuario: string | null
  custodio?: string | null
}): string | null => e.usuario?.trim() || e.custodio?.trim() || null

export const nombreDeEquipo = (e: {
  codigo: string | null
  serial: string | null
  mac: string | null
  nombre: string | null
  ip?: string | null
  codigoTic?: string | null
}): string =>
  e.codigoTic
    ? e.codigo
      ? `${e.codigoTic} (${e.codigo})`
      : e.codigoTic
    : e.codigo
      ? e.codigo
      : e.serial
        ? `Serie ${e.serial}`
        : e.mac
          ? `MAC ${e.mac}`
          : e.nombre
            ? e.nombre
            : e.ip
              ? `IP ${e.ip}`
              : '-'

// Columnas que solo numeran las filas ("N°", "ORD", "ITEM"): no son un dato del equipo
const COLUMNA_DE_ORDEN = new Set([
  'N',
  'NO',
  'NRO',
  'NUM',
  'NUMERO',
  'ORD',
  'ORDEN',
  'ITEM',
  'NUMERAL'
])

// "SIN", "N/A" o "NINGUNA" en la directoria o la seccion es que no la tiene (085)
const SIN_LUGAR = /^(SIN|S\/?N|N\/?A|NA|NINGUNA|NINGUNO|-+|\.+)$/
const lugarEscrito = (valor: string): string | null => {
  const t = limpio(valor, 100)?.toUpperCase() ?? null
  return t && !SIN_LUGAR.test(t) ? t : null
}

// Revisa las filas de datos con el mapeo elegido. titulos: la fila de titulos (para los "otros
// datos"); numeroPrimeraFila: la fila del archivo donde empiezan los datos, para que los errores
// digan la fila que ve el usuario. Las filas vacias se saltan.
export function revisarInventario(
  filas: string[][],
  mapeo: MapeoInventario,
  titulos: string[],
  numeroPrimeraFila: number
): { validas: FilaInventario[]; errores: ErrorFilaInventario[] } {
  const validas: FilaInventario[] = []
  const errores: ErrorFilaInventario[] = []
  // Las filas ya leidas por cada dato que reconoce al equipo
  interface Leida {
    fila: number
    codigo: string | null
    serial: string | null
    mac: string | null
  }
  const vistos = new Map<string, Leida[]>()
  const choca = (a: string | null, b: string | null): boolean => !!a && !!b && a !== b
  const usadas = new Set(Object.values(mapeo))
  const celda = (fila: string[], dato: DatoEquipo): string => {
    const i = mapeo[dato]
    return i === undefined ? '' : String(fila[i] ?? '')
  }

  filas.forEach((fila, i) => {
    const numero = numeroPrimeraFila + i
    if (fila.every((v) => !String(v ?? '').trim())) return

    let codigo: string | null = normalizarCodigo(celda(fila, 'codigo'))
    if (!codigo || SIN_CODIGO.test(codigo)) codigo = null
    // Un codigo del bien siempre lleva cifras: un texto sin ninguna ("(OFICINA CON LLAVE)") es una
    // nota y se guarda en los otros datos (085)
    const notaCodigo = codigo && !/\d/.test(codigo) ? limpio(celda(fila, 'codigo'), 200) : null
    if (notaCodigo) codigo = null
    const serial = normalizarSerie(celda(fila, 'serial'))
    const mac = normalizarMac(celda(fila, 'mac'))
    const nombre = limpio(celda(fila, 'nombre'), 120)?.toUpperCase() ?? null
    const ip = limpio(celda(fila, 'ip'), 45)
    const equipo = nombreDeEquipo({ codigo, serial, mac, nombre, ip })
    const error = (motivo: string): void => {
      errores.push({ fila: numero, equipo: equipo === '-' ? '' : equipo, motivo })
    }

    if (codigo && /\d\s*[GMT]B$/.test(codigo)) {
      return error('El código del bien parece una capacidad (GB): ¿columna corrida?')
    }
    if (codigo && codigo.length > 30) return error('El código del bien tiene más de 30 caracteres.')
    // Sin codigo, serie, MAC, nombre ni IP el equipo entra igual si la fila lo describe (al menos dos
    // datos como responsable, marca, procesador o seccion): queda sin identificar y en otra carga se
    // reconoce por su responsable, marca y procesador (085). Una fila con un solo dato suelto (un
    // total, una nota) no es un equipo.
    const describen = (
      [
        'responsable',
        'usuario',
        'tipo',
        'marca',
        'modelo',
        'procesador',
        'memoria',
        'almacenamiento',
        'sistema',
        'ubicacion',
        'area'
      ] as DatoEquipo[]
    ).filter((d) => celda(fila, d).trim()).length
    if (!codigo && !serial && !mac && !nombre && !ip && describen < 2) {
      return error(
        'No se puede reconocer el equipo: no tiene código del bien, serie, MAC, nombre ni IP.'
      )
    }
    // Un mismo equipo dos veces en el archivo. Con codigo del bien, solo si se repite el codigo. Sin
    // codigo, si su serie, MAC, nombre o IP ya estan en otra fila: la base lo reconoceria como ese
    // otro equipo (asi una segunda carga del mismo archivo no encuentra dos filas para un equipo).
    const claves = codigo
      ? [`C ${codigo}`]
      : [
          serial && `S ${serial}`,
          mac && `M ${mac}`,
          nombre && `N ${nombre}`,
          ip && `I ${ip}`
        ].filter((c): c is string => Boolean(c))
    // El mismo nombre o IP con otra serie o MAC es otro equipo (la IP cambia de PC), y la misma MAC
    // con otra serie tambien: un adaptador de red que se presta. Igual lo decide la base (071).
    const anterior = claves
      .flatMap((c) =>
        (vistos.get(c) ?? []).filter(
          (v) =>
            /^[CS] /.test(c) ||
            !(choca(v.serial, serial) || (!c.startsWith('M ') && choca(v.mac, mac)))
        )
      )
      .at(0)
    if (anterior) return error(`Repetido: ya está en la fila ${anterior.fila}.`)
    const todas = [
      codigo && `C ${codigo}`,
      serial && `S ${serial}`,
      mac && `M ${mac}`,
      nombre && `N ${nombre}`,
      ip && `I ${ip}`
    ].filter((c): c is string => Boolean(c))
    const leida = { fila: numero, codigo, serial, mac }
    for (const c of todas) vistos.set(c, [...(vistos.get(c) ?? []), leida])

    // La cedula solo si es valida; si no, queda el nombre para buscarlo. Sin columna propia o vacia,
    // la del TAG.
    const tag = normalizarTag(celda(fila, 'tag'))
    const cedulaEscrita = normalizarTag(celda(fila, 'cedula')) ?? tag
    const cedula = cedulaEscrita && revisarCedula(cedulaEscrita).valida ? cedulaEscrita : null
    const responsable = limpio(celda(fila, 'responsable'), 150)?.toUpperCase() ?? null
    const correo = limpio(celda(fila, 'correo'), 150)?.toLowerCase() ?? null

    // Las columnas que no se relacionaron, con titulo y valor (menos el numero de orden de la fila)
    const otros: Record<string, string> = {}
    // Un TAG que no es una cedula se conserva aqui, para no perderlo
    const tagEscrito = limpio(celda(fila, 'tag'), 200)
    if (tagEscrito && !tag) otros['TAG'] = tagEscrito
    // Equipo personal: lo escriben en el codigo, la serie o la MAC. Se deja tambien en otros datos.
    const dicePersonal = (['codigo', 'serial', 'mac'] as DatoEquipo[]).some((d) =>
      /^PERSONAL$/i.test(celda(fila, d).trim())
    )
    if (dicePersonal) otros['Equipo'] = 'PERSONAL'
    if (notaCodigo) otros['Nota en el código del bien'] = notaCodigo
    const sinPersona = responsable && NOTA_SIN_PERSONA.test(responsable) ? responsable : null
    if (sinPersona) otros['Nota del responsable'] = sinPersona
    titulos.forEach((t, c) => {
      const titulo = limpio(t, 60)
      const valor = limpio(fila[c], 200)
      if (usadas.has(c) || !titulo || !valor || COLUMNA_DE_ORDEN.has(normalizarTitulo(titulo)))
        return
      if (/^Columna \d+$/.test(titulo) || Object.keys(otros).length >= 40) return
      otros[titulo] = valor
    })

    validas.push({
      fila: numero,
      codigo,
      serial,
      mac,
      nombre,
      tag,
      cedula,
      responsable:
        responsable && !sinPersona && !NO_ES_PERSONA.test(responsable) ? responsable : null,
      usuario: limpio(celda(fila, 'usuario'), 100),
      correo: correo && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo) ? correo : null,
      tipo: limpio(celda(fila, 'tipo'), 30)?.toUpperCase() ?? null,
      propiedad:
        deLista(celda(fila, 'propiedad'), PROPIEDADES) ?? (dicePersonal ? 'PERSONAL' : null),
      marca: marcaOModelo(celda(fila, 'marca'), 80)?.toUpperCase() ?? null,
      modelo: marcaOModelo(celda(fila, 'modelo'), 120),
      procesador: limpio(celda(fila, 'procesador'), 120),
      memoria: conUnidad(limpio(celda(fila, 'memoria'), 60), 256),
      almacenamiento: conUnidad(limpio(celda(fila, 'almacenamiento'), 60), 10000),
      sistema: limpio(celda(fila, 'sistema'), 120),
      ip,
      conexion: deLista(celda(fila, 'conexion'), CONEXIONES),
      directorioActivo: deLista(celda(fila, 'directorioActivo'), DIRECTORIO),
      ubicacion: lugarEscrito(celda(fila, 'ubicacion')),
      area: lugarEscrito(celda(fila, 'area')),
      otros: Object.keys(otros).length > 0 ? otros : null
    })
  })
  return { validas, errores }
}

// Palabras de un nombre, en MAYUSCULAS y sin tildes (la N se queda)
export const palabrasNombre = (texto: string): string[] =>
  texto
    .toUpperCase()
    .normalize('NFD')
    .replace(/Ñ/g, 'Ñ')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^A-ZÑ]+/)
    .filter((p) => p.length > 1)

export interface PersonaParaCruce {
  cedula: string
  palabras: Set<string>
  // Grado segun el escalafon ("SUBS") y reparto (2026-11-10: ayudan cuando el nombre es corto)
  grado?: string
  repartoId?: number
  // "SGOS SORIA GAVILEMA DIEGO PAUL", para mostrarla entre las personas posibles (085)
  nombre?: string
  // Sigla del reparto, para decir "en COED" entre las personas posibles (085)
  reparto?: string
}

// Como escriben el grado en los inventarios hechos a mano y a que grados del escalafon corresponde.
// "SP" o "SERVIDOR" es cualquier servidor publico.
const SERVIDOR = ['SPCO', 'SPNP', 'SPNR']
const ALIAS_GRADO: Record<string, string[]> = {
  CABOP: ['CBOP'],
  COBP: ['CBOP'],
  CBO: ['CBOP', 'CBOS'],
  SBOP: ['SUBP'],
  SBUP: ['SUBP'],
  SBOS: ['SUBS'],
  SPRN: ['SPNR'],
  SNP: ['SPNP'],
  SNPV: ['SPNP'],
  CPTN: ['CAPT'],
  CP: ['CAPT', 'CPTO'],
  TC: ['TCRN'],
  TNCRN: ['TCRN'],
  TRP: ['TRBP'],
  TRB: ['TRBP'],
  SP: SERVIDOR,
  SERP: SERVIDOR,
  SVPR: SERVIDOR,
  SERVIDOR: SERVIDOR,
  SERVIDORA: SERVIDOR,
  CIVIL: SERVIDOR
}
// Palabras que no son parte del nombre
const NO_NOMBRE = new Set(['USUARIO', 'SR', 'SRA', 'SRTA', 'ING', 'LCDO', 'LCDA', 'DR', 'DRA'])

// Busca al responsable en el escalafon por su nombre ("SUBS CARLOS TOAPANTA"): sin el grado, cada
// palabra tiene que estar en los nombres de la persona. Si coinciden varias, se queda con las del
// mismo grado y despues con las del reparto del inventario. Devuelve la cedula si queda una sola
// persona, 'varias' si quedan mas (hay que elegirla a mano) o null si no hay ninguna.
export function cruzarResponsable(
  texto: string,
  personas: PersonaParaCruce[],
  grados: Set<string>,
  repartoId?: number
): string | 'varias' | null {
  const todas = palabrasNombre(texto)
  // Los grados que se nombran en el texto (con sus formas mal escritas)
  const delTexto = new Set(todas.flatMap((p) => (grados.has(p) ? [p] : (ALIAS_GRADO[p] ?? []))))
  const palabras = todas.filter((p) => !grados.has(p) && !ALIAS_GRADO[p] && !NO_NOMBRE.has(p))
  if (palabras.length < 2) return null
  let encontradas = personas.filter((p) => palabras.every((w) => p.palabras.has(w)))
  const afinar = (filtro: (p: PersonaParaCruce) => boolean): void => {
    if (encontradas.length > 1 && encontradas.some(filtro)) encontradas = encontradas.filter(filtro)
  }
  if (delTexto.size > 0) afinar((p) => p.grado !== undefined && delTexto.has(p.grado))
  if (repartoId !== undefined) afinar((p) => p.repartoId === repartoId)
  if (encontradas.length === 1) return encontradas[0].cedula
  return encontradas.length > 1 ? 'varias' : null
}

// Una persona posible para un responsable por confirmar, con por que no es segura
export interface CandidatoResponsable {
  cedula: string
  nombre: string
  motivo: string
}

// Lo que dice la carga inteligente del responsable (085): la cedula si es seguro, o las personas
// posibles para elegir en la vista previa
export interface ResponsableBuscado {
  cedula: string | null
  dudoso: boolean
  candidatos: CandidatoResponsable[]
}

// Dos palabras iguales o con una letra de diferencia (una de mas, de menos o cambiada): "JHONN" y
// "JHON", "RRIERA" y "RIERA", "GISELLA" y "GISELA"
function casiIgual(a: string, b: string): boolean {
  if (a === b) return true
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  const resto = (x: string, desde: number): string => x.slice(desde)
  return (
    resto(a, i + 1) === resto(b, i + 1) ||
    resto(a, i + 1) === resto(b, i) ||
    resto(a, i) === resto(b, i + 1)
  )
}

// Busca al responsable por su nombre, como cruzarResponsable, pero solo lo da por seguro si queda una
// sola persona con el mismo grado (si el texto lo dice) y del reparto de la carga. Si no, devuelve las
// personas posibles (hasta 5, las mas parecidas primero): otro grado (un ascenso), otro reparto,
// varias personas o un nombre con una letra de diferencia. Sin nadie parecido, sin candidatos.
export function buscarResponsable(
  texto: string,
  personas: PersonaParaCruce[],
  grados: Set<string>,
  repartoId: number
): ResponsableBuscado {
  const nada: ResponsableBuscado = { cedula: null, dudoso: false, candidatos: [] }
  const todas = palabrasNombre(texto)
  const delTexto = new Set(todas.flatMap((p) => (grados.has(p) ? [p] : (ALIAS_GRADO[p] ?? []))))
  const palabras = todas.filter((p) => !grados.has(p) && !ALIAS_GRADO[p] && !NO_NOMBRE.has(p))
  if (palabras.length < 2) return nada
  let parecido = false
  let posibles = personas.filter((p) => palabras.every((w) => p.palabras.has(w)))
  if (posibles.length === 0) {
    // Una letra de diferencia, solo en palabras de 4 letras o mas
    parecido = true
    posibles = personas.filter((p) =>
      palabras.every(
        (w) => p.palabras.has(w) || (w.length >= 4 && [...p.palabras].some((q) => casiIgual(w, q)))
      )
    )
  }
  if (posibles.length === 0) return nada
  const mismoGrado = (p: PersonaParaCruce): boolean =>
    delTexto.size === 0 || (p.grado !== undefined && delTexto.has(p.grado))
  const mismoReparto = (p: PersonaParaCruce): boolean => p.repartoId === repartoId
  // Las mas parecidas primero: mismo grado y mismo reparto
  const puntos = (p: PersonaParaCruce): number =>
    (mismoGrado(p) ? 2 : 0) + (mismoReparto(p) ? 1 : 0)
  posibles = [...posibles].sort((a, b) => puntos(b) - puntos(a))
  const mejores = posibles.filter((p) => puntos(p) === 3)
  if (!parecido && mejores.length === 1) {
    return { cedula: mejores[0].cedula, dudoso: false, candidatos: [] }
  }
  return {
    cedula: null,
    dudoso: true,
    candidatos: posibles.slice(0, 5).map((p) => ({
      cedula: p.cedula,
      nombre: p.nombre ?? p.cedula,
      motivo:
        [
          parecido && 'nombre parecido',
          !mismoGrado(p) && `grado ${p.grado ?? 'distinto'}`,
          !mismoReparto(p) && `en ${p.reparto ?? 'otro reparto'}`,
          posibles.length > 1 && 'hay varias personas'
        ]
          .filter(Boolean)
          .join(', ') || 'revisar'
    }))
  }
}

// Catalogo de directorias con sus secciones (migracion 024)
export interface DirectoriaCatalogo {
  id: number
  nombre: string
  secciones: { id: number; nombre: string }[]
  // El reparto de una directoria propia (085); null en las generales de la sede
  repartoId?: number | null
}

// Palabras que no cuentan para abreviar una unidad
const SIN_PESO = new Set(['DE', 'DEL', 'LA', 'LAS', 'LOS', 'EL', 'Y', 'E', 'EN', 'PARA'])

// La abreviatura que se propone para una unidad del archivo que no esta en el catalogo (085), como
// se escriben las directorias: solo letras y hasta 10. Una palabra, sus primeras 10 letras
// ("FINANZAS"); varias, las 3 primeras de cada una ("EDUCACION MILITAR" queda EDUMIL). Se puede
// cambiar en la vista previa.
export function abreviarUnidad(texto: string): string {
  const palabras = sinTildes(texto)
    .toUpperCase()
    .split(/[^A-ZÑ]+/)
    .filter((p) => p.length > 1 && !SIN_PESO.has(p))
  if (palabras.length === 0) return ''
  if (palabras.length === 1) return palabras[0].slice(0, 10)
  return palabras
    .map((p) => p.slice(0, 3))
    .join('')
    .slice(0, 10)
}

// Como escriben las directorias en los inventarios hechos a mano (ya sin espacios ni tildes)
const ALIAS_DIRECTORIA: Record<string, string> = {
  MANTENIMIENTO: 'MANTO',
  INTELIGENCIA: 'INTELIG',
  SECRETARIAGENERAL: 'SEGRAL',
  ARCHIVOCENTRALSEGRAL: 'SEGRAL',
  ESTADOMAYOR: 'ESTMAYOR',
  COMUNICACIONSOCIAL: 'COMSOC',
  COMUNICACIONESTRATEGICO: 'COMSOC',
  INFRAESTRUCTURA: 'INFRA',
  INFRAEXTRUCTURA: 'INFRA',
  INSFRESTRUCTURA: 'INFRA',
  DEFENSAAEREA: 'DEFAEREA',
  DEFENSAAREA: 'DEFAEREA',
  INSPECTORIA: 'INSPEC',
  RINTERINSTITUCIONALES: 'RELINTER',
  RELACIONESINTERINSTITUCIONALES: 'RELINTER',
  COMANDANCIAGENERAL: 'COMGRAL',
  CONTRATO: 'CONTRATOS',
  RECURSOSHUMANOS: 'RRHH',
  TALENTOHUMANO: 'RRHH'
}
const ALIAS_SECCION: Record<string, string> = {
  ASESORIALEGAL: 'ASESLEGAL',
  SEGURIDADOPERACIONAL: 'SEGOPERAC',
  TRANSPORTACION: 'TRANSPORTE',
  CONTROLBIENES: 'CONTBIENES',
  TICS: 'TICS',
  ARMAMAMENTO: 'ARMAMENTO'
}

// Una seccion de la directoria por su nombre: igual, o uno empieza con el otro ("CONTABILIDAD" es
// CONTABILID, "ABASTECIMIENTOS" es ABASTEC)
function seccionDe(texto: string, d: DirectoriaCatalogo): number | null {
  const t = ALIAS_SECCION[texto] ?? texto
  if (t.length < 3) return null
  const s = d.secciones.find((x) => {
    const n = normalizarTitulo(x.nombre)
    return n === t || (n.length >= 5 && t.startsWith(n)) || (t.length >= 5 && n.startsWith(t))
  })
  return s?.id ?? null
}

// La directoria y la seccion de un equipo segun la ubicacion y el area del inventario. La ubicacion
// puede traer las dos ("FINANZAS TESORERIA", "DIRACE TRANSPORTACION"). null si no se reconoce.
export function directoriaDe(
  ubicacion: string | null,
  area: string | null,
  catalogo: DirectoriaCatalogo[]
): { directoriaId: number; seccionId: number | null } | null {
  if (!ubicacion) return null
  const palabras = ubicacion
    .split(/[\s/]+/)
    .map(normalizarTitulo)
    .filter(Boolean)
  const porNombre = (t: string): DirectoriaCatalogo | undefined => {
    const nombre = ALIAS_DIRECTORIA[t] ?? t
    return catalogo.find((d) => normalizarTitulo(d.nombre) === nombre)
  }
  // Primero la ubicacion completa; si no, sus primeras palabras y el resto es la seccion
  for (let n = palabras.length; n >= 1; n--) {
    const d = porNombre(palabras.slice(0, n).join(''))
    if (!d) continue
    const resto = palabras.slice(n).join('')
    const seccionId =
      (resto ? seccionDe(resto, d) : null) ?? (area ? seccionDe(normalizarTitulo(area), d) : null)
    return { directoriaId: d.id, seccionId }
  }
  // "ARCHIVO CENTRAL /SEGRAL": la directoria al final
  for (const p of palabras) {
    const d = porNombre(p)
    if (d)
      return { directoriaId: d.id, seccionId: area ? seccionDe(normalizarTitulo(area), d) : null }
  }
  return null
}

// Ajusta el mapeo sugerido: en la plantilla de activos la columna "NOMBRE" trae el nombre del
// responsable y no el del equipo. Si casi todos sus valores son iguales a los del responsable, no
// se usa como nombre del equipo.
// "USUARIO" en una matriz hecha a mano es la persona ("SUBS PEREZ JUAN") y en OCS la cuenta de Windows
// ("jperez"). Sin TAG ni otra columna del responsable, si casi todos son nombres con espacios, es la
// persona.
// "DOMINIO" puede traer el nombre del dominio o WORKGROUP (OCS) en vez de AGREGADO o PENDIENTE: entonces
// no es ese dato y se conserva en los otros datos del equipo.
export function ajustarMapeo(sugerido: MapeoInventario, datos: string[][]): MapeoInventario {
  const original = { ...sugerido }
  const dominio = original.directorioActivo
  if (dominio !== undefined) {
    const valores = datos.map((f) => String(f[dominio] ?? '').trim()).filter(Boolean)
    if (valores.length > 0 && !valores.some((v) => deLista(v, DIRECTORIO))) {
      delete original.directorioActivo
    }
  }
  let mapeo = original
  const { usuario } = original
  if (usuario !== undefined && original.responsable === undefined && original.tag === undefined) {
    const valores = datos.map((f) => String(f[usuario] ?? '').trim()).filter(Boolean)
    const nombres = valores.filter((v) => palabrasNombre(v).length > 1 && !/[\\@]/.test(v)).length
    if (valores.length > 0 && nombres / valores.length >= 0.6) {
      mapeo = { ...original, responsable: usuario }
      delete mapeo.usuario
    }
  }
  const { nombre, responsable } = mapeo
  if (nombre === undefined || responsable === undefined) return mapeo
  const pares = datos
    .map((f) => [String(f[nombre] ?? '').trim(), String(f[responsable] ?? '').trim()])
    .filter(([a]) => a)
  const iguales = pares.filter(([a, b]) => a.toUpperCase() === b.toUpperCase()).length
  if (pares.length === 0 || iguales / pares.length < 0.6) return mapeo
  const sinNombre = { ...mapeo }
  delete sinNombre.nombre
  return sinNombre
}
