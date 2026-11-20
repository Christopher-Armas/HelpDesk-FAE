// Crea la clave de firma de las actualizaciones (2026-11-19). Se corre UNA vez, en la PC de TICs:
//   npm run clave-firma
// o con otra carpeta para la clave privada:
//   npm run clave-firma -- "E:\Claves\clave_privada_firma.pem"
// - La clave privada se guarda cifrada con una frase que se escribe aqui (no se muestra). Va FUERA
//   del proyecto (nunca a git ni al instalador). Guardela tambien en una USB: sin ella no se pueden
//   publicar versiones nuevas, y una clave nueva obliga a reinstalar a mano en todas las PCs.
// - La clave publica se escribe en src/main/clavePublicaFirma.ts y va dentro del programa.
// No sobrescribe una clave que ya existe.

/* eslint-disable @typescript-eslint/explicit-function-return-type -- Los archivos .mjs no admiten tipos de retorno TypeScript. */

import { createHash, generateKeyPairSync } from 'crypto'
import { existsSync, mkdirSync, writeFileSync } from 'fs'
import { dirname, join, relative, resolve } from 'path'
import { fileURLToPath } from 'url'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const destino = resolve(process.argv[2] ?? 'D:\\HelpDesk_firma\\clave_privada_firma.pem')
const archivoPublica = join(raiz, 'src', 'main', 'clavePublicaFirma.ts')

/** @param {string} texto @returns {never} */
function salir(texto) {
  console.error(`\n${texto}\n`)
  process.exit(1)
}

if (!relative(raiz, destino).startsWith('..')) {
  salir('La clave privada no puede ir dentro del proyecto. Elija otra carpeta.')
}
if (existsSync(destino)) {
  salir(`Ya existe ${destino}. No se sobrescribe: si de verdad quiere otra, muévala primero.`)
}

// Pide un texto sin mostrarlo en la pantalla
/** @param {string} pregunta @returns {Promise<string>} */
function pedirOculto(pregunta) {
  return new Promise((resolver) => {
    process.stdout.write(pregunta)
    const entrada = process.stdin
    entrada.setRawMode(true)
    entrada.resume()
    entrada.setEncoding('utf8')
    let texto = ''
    /** @param {string} c @returns {void} */
    const alTeclear = (c) => {
      if (c === '\r' || c === '\n') {
        entrada.setRawMode(false)
        entrada.pause()
        entrada.off('data', alTeclear)
        process.stdout.write('\n')
        resolver(texto)
      } else if (c === '\u0003') {
        process.stdout.write('\n')
        process.exit(1)
      } else if (c === '\u0008' || c === '\u007f') {
        texto = texto.slice(0, -1)
      } else {
        texto += c
      }
    }
    entrada.on('data', alTeclear)
  })
}

console.log('Clave de firma de las actualizaciones del HelpDesk')
console.log(`La clave privada se guardará en: ${destino}\n`)
const frase = await pedirOculto('Frase para proteger la clave (12 caracteres o más): ')
if (frase.length < 12) salir('La frase es muy corta: use 12 caracteres o más.')
if ((await pedirOculto('Escríbala otra vez: ')) !== frase) salir('Las frases no coinciden.')

const { publicKey, privateKey } = generateKeyPairSync('ed25519', {
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase: frase }
})

mkdirSync(dirname(destino), { recursive: true })
writeFileSync(destino, privateKey, { flag: 'wx' })
writeFileSync(
  archivoPublica,
  `// Clave pública de TICs para revisar la firma de las actualizaciones (Ed25519). La escribe
// scripts/crear_clave_firma.mjs ("npm run clave-firma"); la clave privada queda con TICs, fuera
// del proyecto y cifrada con su frase. Creada el ${new Date().toISOString().slice(0, 10)}.
export const CLAVE_PUBLICA_FIRMA = \`${publicKey.trim()}\`
`
)

const huella = createHash('sha256').update(publicKey).digest('hex').slice(0, 16)
console.log(`\nListo.
- Clave privada (cifrada): ${destino}
  Cópiela también a una USB y guárdela con la frase, en lugares distintos.
- Clave pública escrita en src/main/clavePublicaFirma.ts (huella ${huella}).
  Desde ahora, los instaladores que se armen la llevan dentro.`)
