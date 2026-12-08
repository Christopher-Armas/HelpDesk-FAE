// Reune un instalador ya construido y herramientas de provision sin datos privados.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const version = JSON.parse(fs.readFileSync(path.join(raiz, 'package.json'), 'utf8')).version
const nombre = `HelpDesk-${version}-Windows-x64-${new Date().toISOString().replace(/[:.]/g, '-')}`
const destino = path.join(raiz, 'dist', nombre)
const instalador = 'HelpDesk-TI-Instalador.exe'
const archivos = [
  [path.join('dist', instalador), path.join('CLIENTES', instalador)],
  ['docs/INSTALACION.md', 'SERVIDOR/INSTALACION.md'],
  ['docs/COMO_USAR_HELPDESK.md', 'CLIENTES/COMO_USAR_HELPDESK.md'],
  [
    'docs/manuales/Manual_de_usuario_HelpDesk_TI.docx',
    'CLIENTES/Manual_de_usuario_HelpDesk_TI.docx'
  ],
  ['docs/manuales/Manual_tecnico_HelpDesk_TI.docx', 'SERVIDOR/Manual_tecnico_HelpDesk_TI.docx'],
  // En blanco: se imprime y se llena a mano
  ['docs/manuales/Hoja_de_claves_HelpDesk_TI.docx', 'SERVIDOR/Hoja_de_claves_HelpDesk_TI.docx'],
  ['scripts/Preparar equipo principal.bat', 'SERVIDOR/Preparar equipo principal.bat'],
  ['scripts/preparar_equipo_principal.ps1', 'SERVIDOR/preparar_equipo_principal.ps1'],
  ['config.example.json', 'SERVIDOR/config.example.json'],
  // Base nueva y vacia en un solo archivo y los permisos de la app. Una base que ya existe se pone
  // al dia con el historial de DESARROLADORES/migraciones
  ['db/base_completa.sql', 'SERVIDOR/db/base_completa.sql'],
  ['db/usuario_app.sql', 'SERVIDOR/db/usuario_app.sql']
]
// Instalador oficial de PostgreSQL 18 para el asistente del servidor, que lo busca en SERVIDOR:
//   npm run entrega:instalacion -- "RUTA\\postgresql-18.x-windows-x64.exe"
const postgres = process.argv[2] ? path.resolve(process.argv[2]) : null
if (postgres && !/^postgresql-18[\w.-]*\.exe$/i.test(path.basename(postgres)))
  throw Error('Se necesita el instalador de PostgreSQL 18 (postgresql-18...exe)')
if (postgres) archivos.push([postgres, path.join('SERVIDOR', path.basename(postgres))])
else console.warn('Sin el instalador de PostgreSQL: el asistente del servidor pedira elegirlo')
const extensiones = {
  imagenes: ['.sql', '.json', '.mjs', '.md'],
  migraciones: ['.sql', '.md'],
  respaldos: ['.ps1'],
  servidor: ['.ps1']
}
for (const [carpeta, permitidas] of Object.entries(extensiones)) {
  for (const entrada of fs.readdirSync(path.join(raiz, 'db', carpeta), { withFileTypes: true })) {
    if (!entrada.isFile()) continue
    if (!permitidas.includes(path.extname(entrada.name))) continue
    archivos.push([
      path.join('db', carpeta, entrada.name),
      path.join('SERVIDOR', 'db', carpeta, entrada.name)
    ])
  }
}
for (const [origen] of archivos) {
  const archivo = path.resolve(raiz, origen)
  if (!fs.statSync(archivo).isFile() || fs.lstatSync(archivo).isSymbolicLink())
    throw Error('Archivo no permitido: ' + origen)
}
fs.mkdirSync(destino)
fs.writeFileSync(
  path.join(destino, 'EMPEZAR_AQUI.md'),
  '# HelpDesk TI\n\nPara usar el programa, abra la carpeta CLIENTES. Ahi estan el instalador y una guia corta.\n\nLa persona que prepara las computadoras debe dejarlas listas antes de entregarlas al personal.\n\nLa carpeta SERVIDOR es solo para quien prepara y mantiene el sistema.\n'
)
// Funcion JavaScript ejecutada por Node sin compilacion TypeScript.
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
const huella = async (archivo) => {
  const hash = createHash('sha256')
  for await (const bloque of fs.createReadStream(archivo)) hash.update(bloque)
  return hash.digest('hex')
}
const manifiesto = [
  {
    archivo: 'EMPEZAR_AQUI.md',
    bytes: fs.statSync(path.join(destino, 'EMPEZAR_AQUI.md')).size,
    sha256: await huella(path.join(destino, 'EMPEZAR_AQUI.md'))
  }
]
for (const [origen, relativo] of archivos) {
  const archivo = path.join(destino, relativo)
  fs.mkdirSync(path.dirname(archivo), { recursive: true })
  fs.copyFileSync(path.resolve(raiz, origen), archivo, fs.constants.COPYFILE_EXCL)
  manifiesto.push({
    archivo: relativo.replaceAll('\\', '/'),
    bytes: fs.statSync(archivo).size,
    sha256: await huella(archivo)
  })
}
const rutaManifiesto = path.join(destino, 'MANIFIESTO.json')
fs.writeFileSync(
  rutaManifiesto,
  JSON.stringify({ version, arquitectura: 'Windows x64', archivos: manifiesto }, null, 2) + '\n'
)
const sumas = manifiesto.map((archivo) => `${archivo.sha256}  ${archivo.archivo}`)
sumas.push(`${await huella(rutaManifiesto)}  MANIFIESTO.json`)
fs.writeFileSync(path.join(destino, 'SHA256SUMS.txt'), sumas.join('\n') + '\n')
console.log(
  JSON.stringify(
    {
      carpeta: destino,
      version,
      instalador,
      archivos: manifiesto.length + 2,
      respaldoIncluido: false,
      credencialesIncluidas: false
    },
    null,
    2
  )
)
