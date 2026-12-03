import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz=path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const destino=path.join(raiz,'dist',`entrega-fuente-${new Date().toISOString().replace(/[:.]/g,'-')}`)
const carpetas=['src','db','resources','build','scripts','plantillas','docs']
// Las guias estan en DESARROLADORES/guias; en la entrega van en la raiz
const guias=['README.md','INSTALACION.md','COMO_USAR_HELPDESK.md']
const archivos=['package.json','package-lock.json','electron-builder.yml','electron.vite.config.ts',
  'eslint.config.mjs','tsconfig.json','tsconfig.node.json','tsconfig.web.json','.editorconfig',
  '.prettierrc.yaml','.prettierignore','.gitignore','config.example.json']
const excluido=nombre=>['DESARROLADORES','.git','.vscode','node_modules','out','dist'].includes(nombre)||
  (/^(?:\.env(?:\..*)?|config(?:[-.].*)?\.json|servidor-ca\.crt)$/i.test(nombre)&&nombre!=='config.example.json')||
  /\.(?:backup|dump|log|pem|key|pfx|p12|crt)$/i.test(nombre)||
  /\.drawio(?:\.(?:png|svg|xml))?$/i.test(nombre)||nombre==='.eslintcache'
function copiar(origen,destinoActual){
 const estado=fs.lstatSync(origen)
 if(estado.isSymbolicLink())throw Error('No se admiten enlaces en la entrega: '+path.relative(raiz,origen))
 if(excluido(path.basename(origen)))return
 if(estado.isDirectory()){
  fs.mkdirSync(destinoActual,{recursive:true})
  for(const nombre of fs.readdirSync(origen))copiar(path.join(origen,nombre),path.join(destinoActual,nombre))
 }else fs.copyFileSync(origen,destinoActual,fs.constants.COPYFILE_EXCL)
}
fs.mkdirSync(path.dirname(destino),{recursive:true})
fs.mkdirSync(destino)
for(const nombre of guias)fs.copyFileSync(path.join(raiz,'DESARROLADORES','guias',nombre),path.join(destino,nombre),fs.constants.COPYFILE_EXCL)
for(const nombre of [...carpetas,...archivos]){
 const origen=path.join(raiz,nombre)
 if(!fs.existsSync(origen))throw Error('Falta un archivo necesario: '+nombre)
 copiar(origen,path.join(destino,nombre))
}
let cantidad=0
const texto=new Set(['.ts','.tsx','.js','.mjs','.cjs','.css','.html','.sql','.ps1','.bat','.nsh','.yml','.yaml','.md','.json'])
function revisar(dir){
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const archivo=path.join(dir,e.name)
  if(excluido(e.name))throw Error('Archivo excluido encontrado: '+e.name)
  if(e.isDirectory())revisar(archivo)
  else {
   cantidad++
   if(texto.has(path.extname(e.name))&&e.name!=='package-lock.json'&&/\b(?:claude|codex|anthropic|openai)\b/i.test(fs.readFileSync(archivo,'utf8')))
    throw Error('Referencia interna encontrada en '+path.relative(destino,archivo))
  }
 }
}
revisar(destino)
console.log(JSON.stringify({carpetaEntrega:destino,archivos:cantidad,materialInternoExcluido:true},null,2))
