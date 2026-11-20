// Crea un administrador de la app o le cambia la clave (y lo desbloquea). Requiere las migraciones
// 017 y 018. Al final muestra el codigo de recuperacion nuevo.
// Se corre en la PC servidor, desde la carpeta del proyecto:
//   node db/admin/crear_admin.mjs
// Pide el usuario, el nombre y la clave (no se ve al escribirla). La clave se guarda cifrada en la
// base (bcrypt); no queda en ningun archivo.
// Es JavaScript (se corre con node sin compilar): no lleva tipos de TypeScript.
/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { createInterface } from 'readline'
import pg from 'pg'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
// Seccion "admin" de config.json (postgres). La de "db" es de la app: usuario limitado y clave cifrada.
const archivoConfig = JSON.parse(readFileSync(join(raiz, 'config.json'), 'utf-8'))
const config = archivoConfig.admin ?? archivoConfig.db
if (!config.password) {
  console.error('Falta la sección "admin" (usuario postgres con su clave) en config.json.')
  process.exit(1)
}

const leer = createInterface({ input: process.stdin, output: process.stdout })
const preguntar = (texto) => new Promise((ok) => leer.question(texto, ok))

// Pide la clave sin mostrarla en la pantalla
function preguntarClave(texto) {
  return new Promise((ok) => {
    process.stdout.write(texto)
    const anterior = leer._writeToOutput
    leer._writeToOutput = () => {}
    leer.question('', (clave) => {
      leer._writeToOutput = anterior
      process.stdout.write('\n')
      ok(clave)
    })
  })
}

const usuario = (await preguntar('Usuario (minúsculas, sin espacios): ')).trim().toLowerCase()
const nombre = (await preguntar('Nombre (grado y nombres): ')).trim()
const clave = await preguntarClave('Clave (mínimo 8 caracteres): ')
const repetida = await preguntarClave('Repita la clave: ')
leer.close()

if (clave !== repetida) {
  console.error('Las claves no coinciden. No se guardó nada.')
  process.exit(1)
}

const db = new pg.Client(config)
await db.connect()
try {
  // Desde la migracion 018 devuelve el codigo de recuperacion (se muestra una sola vez)
  const { rows } = await db.query('SELECT guardar_administrador($1, $2, $3) AS codigo', [
    usuario,
    nombre,
    clave
  ])
  console.log(`Administrador "${usuario}" guardado. Ya puede entrar en la pestaña Administrador.`)
  console.log('')
  console.log(`CÓDIGO DE RECUPERACIÓN: ${rows[0].codigo}`)
  console.log(
    'Anótelo en papel y guárdelo. Sirve para "¿Olvidó su clave?". No se vuelve a mostrar.'
  )
} catch (err) {
  console.error(`No se guardó: ${err.message}`)
  process.exitCode = 1
} finally {
  await db.end()
}
