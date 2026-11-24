// Incluye solo la CA publica del despliegue. Nunca lee claves ni config privada.
import fs from 'node:fs'
import path from 'node:path'
import { X509Certificate } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const destino = path.join(raiz, 'resources', 'conexion-publica.json')
const origen = process.argv[2] ? path.resolve(process.argv[2]) : path.join(raiz, 'servidor-ca.crt')
if (!process.argv[2] && fs.existsSync(destino)) {
  const perfil = JSON.parse(fs.readFileSync(destino, 'utf8'))
  if (perfil.version !== 1 || typeof perfil.ca !== 'string' || /PRIVATE KEY/.test(perfil.ca))
    throw Error('Perfil publico no valido')
  const certificado = new X509Certificate(perfil.ca)
  if (!certificado.ca || Date.parse(certificado.validTo) <= Date.now())
    throw Error('CA publica no valida')
  console.log('Se conserva el perfil publico del despliegue existente')
} else {
  if (!fs.existsSync(origen))
    throw Error('Falta la CA publica del despliegue para preparar el instalador')
  const ca = fs.readFileSync(origen, 'utf8')
  const certificado = new X509Certificate(ca)
  if (/PRIVATE KEY/.test(ca) || !certificado.ca || Date.parse(certificado.validTo) <= Date.now())
    throw Error('Se requiere solo un certificado publico de autoridad')
  fs.writeFileSync(destino, JSON.stringify({ version: 1, ca }, null, 2) + '\n')
  console.log('Perfil publico preparado sin claves ni datos personales')
}
