import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const fuentes = path.join(raiz, 'DESARROLADORES', 'imagenes_fuente')
const definiciones = [
  ['sello_fae', 'db/imagenes/sello_fae.svg', 'image/svg+xml', 'Sello institucional'],
  ['icono_app', 'db/imagenes/icono_app.png', 'image/png', 'Sello del menu y de la ventana'],
  ['escudo_ecuador', 'db/imagenes/escudo_ecuador.png', 'image/png', 'Escudo del Ecuador'],
  ['logo_fae', 'db/imagenes/logo_fae.png', 'image/png', 'Logo de la Fuerza Aerea'],
  ['hoja_logo', 'resources/hoja_logo_limpio.png', 'image/png', 'Encabezado de la hoja de trabajo'],
  ['hoja_marca_agua', 'resources/hoja_marca_agua_limpia.png', 'image/png', 'Marca de agua de la hoja'],
  ['logo_informe_tecnico', 'resources/logo_informe_tecnico.png', 'image/png', 'Logo del informe tecnico'],
  ...['disco_duro', 'tarjeta_de_red', 'fuente_de_poder', 'mainboard', 'memoria_ram', 'monitor', 'teclado', 'mouse'].map(
    (nombre) => [`informe_${nombre}`, `src/renderer/src/assets/informe/${nombre}.png`, 'image/png', `Ilustracion ${nombre.replaceAll('_', ' ')}`]
  )
]
const huella = (datos) => createHash('sha256').update(datos).digest('hex')
const literal = (valor) => `'${valor.replaceAll("'", "''")}'`
const manifiesto = []
const filas = definiciones.map(([clave, archivo, tipo, descripcion]) => {
  const datos = fs.readFileSync(path.join(fuentes, archivo))
  if (datos.length < 1 || datos.length > 2097152) throw Error(`Tamano no permitido: ${clave}`)
  if (tipo === 'image/png' && datos.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw Error(`PNG no valido: ${clave}`)
  manifiesto.push({ clave, tipo, descripcion, tamano: datos.length, sha256: huella(datos) })
  return `(${literal(clave)}, ${literal(descripcion)}, ${literal(tipo)}, decode('${datos.toString('hex')}', 'hex'))`
})
const sql = '-- Datos iniciales de imagenes institucionales. Requiere la tabla imagenes existente.\n' +
  '-- Aplicar con cargar_imagenes.mjs, despues de respaldo y autorizacion de TICs.\n' +
  'INSERT INTO imagenes (clave, descripcion, tipo, datos) VALUES\n' + filas.join(',\n') +
  '\nON CONFLICT (clave) DO UPDATE SET descripcion = EXCLUDED.descripcion, tipo = EXCLUDED.tipo, datos = EXCLUDED.datos\n' +
  'WHERE imagenes.sha256 IS DISTINCT FROM EXCLUDED.sha256 OR imagenes.tipo IS DISTINCT FROM EXCLUDED.tipo OR imagenes.descripcion IS DISTINCT FROM EXCLUDED.descripcion;\n'
const destino = path.join(raiz, 'db', 'imagenes')
fs.writeFileSync(path.join(destino, 'imagenes.sql'), sql)
fs.writeFileSync(path.join(destino, 'imagenes.json'), JSON.stringify({ sqlSha256: huella(sql), imagenes: manifiesto }, null, 2) + '\n')
console.log(JSON.stringify({ imagenes: manifiesto.length, bytesImagenes: manifiesto.reduce((total, imagen) => total + imagen.tamano, 0), sqlSha256: huella(sql), baseModificada: false }, null, 2))
