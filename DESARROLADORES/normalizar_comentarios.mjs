import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const interna = path.dirname(fileURLToPath(import.meta.url))
const raiz = path.dirname(interna)
const copia = path.join(interna, 'historial', 'antes_de_limpiar_comentarios')
const ps = JSON.parse(fs.readFileSync(path.join(interna,'comentarios_powershell.json'),'utf8').replace(/^\uFEFF/,''))
const extensiones = new Set(['.ts','.tsx','.js','.jsx','.mjs','.cjs','.css','.html','.sql','.ps1','.bat','.nsh','.yml','.yaml','.plist','.svg'])
const lista=[]
function recorrer(dir) {
  for(const e of fs.readdirSync(dir,{withFileTypes:true})) {
    if(e.isSymbolicLink() || ['node_modules','.git','out','dist','DESARROLADORES'].includes(e.name))continue
    const archivo=path.join(dir,e.name)
    if(e.isDirectory())recorrer(archivo)
    else if(extensiones.has(path.extname(archivo)))lista.push(archivo)
  }
}
recorrer(raiz)
const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/\bClaude(?: Code)?\b|\bCodex\b|\bAnthropic\b|\bOpenAI\b/gi,'herramienta de desarrollo')
const cambios=[],omitidos=[]
for(const archivo of lista) {
  const bytes=fs.readFileSync(archivo),original=bytes.toString('utf8'),rel=path.relative(raiz,archivo).replaceAll('\\','/')
  if(!Buffer.from(original,'utf8').equals(bytes)){omitidos.push(rel);continue}
  const ext=path.extname(archivo),rangos=new Map()
  const agregar=(a,b)=>{if(b>a)rangos.set(a,{pos:a,end:b})}
  if(/\.(?:[cm]?js|jsx|tsx?|d\.ts)$/.test(archivo)) {
    const fuente=ts.createSourceFile(archivo,original,ts.ScriptTarget.Latest,true)
    const visitar=n=>{
      for(const r of ts.getLeadingCommentRanges(original,n.pos)||[])agregar(r.pos,r.end)
      for(const r of ts.getTrailingCommentRanges(original,n.end)||[])agregar(r.pos,r.end)
      for(const hijo of n.getChildren(fuente))visitar(hijo)
    }
    visitar(fuente)
  } else if(ext==='.ps1') {
    for(const r of ps[rel]||[])agregar(r.inicio,r.fin)
  } else if(['.bat','.nsh','.yml','.yaml'].includes(ext)) {
    const patron=ext==='.bat'?/^[ \t]*(?:REM\b|::)[^\r\n]*/gim:ext==='.nsh'?/^[ \t]*[;#][^\r\n]*/gm:/^[ \t]*#[^\r\n]*/gm
    for(const m of original.matchAll(patron))agregar(m.index,m.index+m[0].length)
  } else if(['.html','.plist','.svg'].includes(ext)) {
    for(const m of original.matchAll(/<!--[\s\S]*?-->/g))agregar(m.index,m.index+m[0].length)
  } else {
    let i=0
    while(i<original.length) {
      if(original[i]==='"'||original[i]==="'") {
        const q=original[i++]
        while(i<original.length){if(original[i]==='\\'){i+=2;continue}if(original[i++]===q){if(ext==='.sql'&&original[i]===q){i++;continue}break}}
      } else if(ext==='.sql'&&original.startsWith('--',i)) {
        const inicio=i;while(i<original.length&&!/[\r\n]/.test(original[i]))i++;agregar(inicio,i)
      } else if(original.startsWith('/*',i)) {
        const inicio=i;let nivel=1;i+=2
        while(i<original.length&&nivel){if(original.startsWith('/*',i)&&ext==='.sql'){nivel++;i+=2}else if(original.startsWith('*/',i)){nivel--;i+=2}else i++}
        agregar(inicio,i)
      } else i++
    }
  }
  let resultado=original
  const anotaciones=[]
  for(const r of [...rangos.values()].sort((a,b)=>b.pos-a.pos)) {
    const antes=original.slice(r.pos,r.end),despues=normalizar(antes)
    if(antes!==despues){resultado=resultado.slice(0,r.pos)+despues+resultado.slice(r.end);anotaciones.push({linea:original.slice(0,r.pos).split('\n').length,antes,despues})}
  }
  if(resultado===original)continue
  if(/\.(?:[cm]?js|jsx|tsx?)$/.test(archivo)&&!archivo.endsWith('.d.ts')) {
    const opciones={fileName:archivo,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,removeComments:true}}
    if(ts.transpileModule(original,opciones).outputText!==ts.transpileModule(resultado,opciones).outputText)throw Error('Cambio fuera de comentarios: '+rel)
  }
  const respaldo=path.join(copia,rel)
  fs.mkdirSync(path.dirname(respaldo),{recursive:true})
  if(fs.existsSync(respaldo))throw Error('Ya existe una copia anterior: '+rel)
  fs.writeFileSync(respaldo,bytes)
  fs.writeFileSync(archivo,resultado)
  cambios.push({archivo:rel,sha256Antes:crypto.createHash('sha256').update(bytes).digest('hex'),anotaciones})
}
fs.writeFileSync(path.join(interna,'NORMALIZACION_COMENTARIOS.json'),JSON.stringify({cambios,omitidos},null,2))
console.log(JSON.stringify({archivosRevisados:lista.length,archivosModificados:cambios.length,comentariosModificados:cambios.reduce((n,c)=>n+c.anotaciones.length,0),omitidos}))
