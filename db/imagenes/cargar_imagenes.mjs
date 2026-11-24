// Revisa o carga el lote institucional. --revisar no conecta a PostgreSQL.
// --cargar requiere respaldo previo y autorizacion del responsable de la base.
// Ejecutar desde la raiz: node db/imagenes/cargar_imagenes.mjs --revisar
import { readFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { createHash } from 'crypto'
import pg from 'pg'

const carpeta = dirname(fileURLToPath(import.meta.url))
const raiz = join(carpeta, '..', '..')
const modo = process.argv.slice(2)
if (modo.length !== 1 || !['--revisar', '--cargar'].includes(modo[0])) {
  console.error('Indique --revisar (sin conectar) o --cargar (modifica las imágenes de la base).')
  process.exit(1)
}
// Git puede cambiar LF a CRLF en Windows; la huella usa siempre saltos LF.
const sql = readFileSync(join(carpeta, 'imagenes.sql'), 'utf8').replace(/\r\n/g, '\n')
const manifiesto = JSON.parse(readFileSync(join(carpeta, 'imagenes.json'), 'utf8'))
const imagenes = manifiesto.imagenes
if (
  createHash('sha256').update(sql).digest('hex') !== manifiesto.sqlSha256 ||
  !Array.isArray(imagenes) ||
  imagenes.length !== 15 ||
  new Set(imagenes.map((imagen) => imagen.clave)).size !== imagenes.length ||
  imagenes.some(
    (imagen) =>
      !/^[a-z0-9_]+$/.test(imagen.clave) ||
      !['image/png', 'image/svg+xml'].includes(imagen.tipo) ||
      !Number.isInteger(imagen.tamano) ||
      imagen.tamano < 1 ||
      imagen.tamano > 2097152 ||
      !/^[a-f0-9]{64}$/.test(imagen.sha256)
  )
) {
  throw new Error(
    'El lote de imágenes está incompleto o su huella no coincide. No se conectó a la base.'
  )
}
console.log(
  `Lote: ${imagenes.length} imágenes, ${imagenes.reduce((total, imagen) => total + imagen.tamano, 0)} bytes.`
)
console.log(`SHA-256 del SQL: ${manifiesto.sqlSha256}`)
if (modo[0] === '--revisar') {
  console.log('Revisión local terminada. No se conectó ni modificó ninguna base.')
  process.exit(0)
}

// Las credenciales se reciben por el entorno de PostgreSQL o por la seccion admin local.
let opciones
if (process.env.PGDATABASE && process.env.PGUSER) {
  opciones = {}
} else {
  const archivo = join(raiz, 'config.json')
  opciones = existsSync(archivo) ? JSON.parse(readFileSync(archivo, 'utf8')).admin : null
}
if (!opciones) {
  console.error(
    'Configure PGDATABASE y PGUSER con una conexión autorizada, o la sección admin local. No se hizo ningún cambio.'
  )
  process.exit(1)
}

const db = new pg.Client({ connectionTimeoutMillis: 5000, ...opciones })
try {
  await db.connect()
  await db.query('BEGIN')
  // Solo crea o actualiza las quince claves del manifiesto. No elimina otras imagenes.
  await db.query(sql)
  const { rows } = await db.query(
    'SELECT clave, tipo, tamano, sha256 FROM imagenes WHERE clave = ANY($1::text[])',
    [imagenes.map((imagen) => imagen.clave)]
  )
  const cargadas = new Map(rows.map((imagen) => [imagen.clave, imagen]))
  if (
    imagenes.some((imagen) => {
      const cargada = cargadas.get(imagen.clave)
      return (
        !cargada ||
        cargada.tipo !== imagen.tipo ||
        cargada.tamano !== imagen.tamano ||
        cargada.sha256 !== imagen.sha256
      )
    })
  ) {
    throw new Error('La verificación del contenido no coincide.')
  }
  await db.query('COMMIT')
  console.log(
    'Las 15 imágenes se guardaron y sus tamaños y huellas coinciden. Reinicie HelpDesk para recargar los recursos.'
  )
} catch (error) {
  await db.query('ROLLBACK').catch(() => {})
  const codigo =
    typeof error.code === 'string' && /^[A-Z0-9]{5}$/.test(error.code) ? ` (${error.code})` : ''
  console.error(
    `No se pudo confirmar la carga${codigo}. TICs debe revisar la conexión, los permisos y el estado del lote antes de reintentar.`
  )
  process.exitCode = 1
} finally {
  await db.end().catch(() => {})
}
