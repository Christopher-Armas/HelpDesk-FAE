// Carga (o actualiza) en la base las imagenes que usa la app. Requiere la migracion 007.
// Usa la seccion "admin" de config.json (usuario postgres). Ejecutar desde la carpeta del proyecto:
//   node db/imagenes/cargar_imagenes.mjs
// La base revisa cada imagen (tipo real, sin codigo) y guarda su huella SHA-256.
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import pg from 'pg'

const carpeta = dirname(fileURLToPath(import.meta.url))
const raiz = join(carpeta, '..', '..')
// Seccion "admin" de config.json (postgres). La de "db" es de la app: usuario limitado y clave cifrada.
const archivoConfig = JSON.parse(readFileSync(join(raiz, 'config.json'), 'utf-8'))
const config = archivoConfig.admin ?? archivoConfig.db
if (!config.password) {
  console.error('Falta la sección "admin" (usuario postgres con su clave) en config.json.')
  process.exit(1)
}

// Imagenes de la app. Para cambiar una, se reemplaza el archivo y se vuelve a ejecutar el script.
const imagenes = [
  {
    clave: 'sello_fae',
    archivo: 'sello_fae.svg',
    tipo: 'image/svg+xml',
    descripcion: 'Sello de la Fuerza Aérea Ecuatoriana: logo del menú lateral'
  },
  {
    clave: 'icono_app',
    archivo: 'icono_app.png',
    tipo: 'image/png',
    descripcion: 'Icono de la ventana y la barra de tareas (sello de la FAE en 256 x 256)'
  },
  {
    clave: 'escudo_ecuador',
    archivo: 'escudo_ecuador.png',
    tipo: 'image/png',
    descripcion:
      'Escudo del Ecuador: encabezado de la orden de trabajo, a la izquierda (imagen de Rosa)'
  },
  {
    clave: 'logo_fae',
    archivo: 'logo_fae.png',
    tipo: 'image/png',
    descripcion: 'Logo de la FAE: encabezado de la orden de trabajo, a la derecha (imagen de Rosa)'
  }
]

const db = new pg.Client(config)
await db.connect()
try {
  for (const imagen of imagenes) {
    const datos = readFileSync(join(carpeta, imagen.archivo))
    const { rows } = await db.query(
      `INSERT INTO imagenes (clave, descripcion, tipo, datos) VALUES ($1, $2, $3, $4)
       ON CONFLICT (clave) DO UPDATE
         SET descripcion = EXCLUDED.descripcion, tipo = EXCLUDED.tipo, datos = EXCLUDED.datos
       RETURNING tamano, sha256`,
      [imagen.clave, imagen.descripcion, imagen.tipo, datos]
    )
    console.log(`${imagen.clave}: ${rows[0].tamano} bytes, SHA-256 ${rows[0].sha256}`)
  }
} finally {
  await db.end()
}
