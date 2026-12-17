import {cpSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const out='dist/editor/'
mkdirSync(out+'ocr',{recursive:true})
for(const dir of ['cmaps','standard_fonts','wasm']){
  cpSync('node_modules/pdfjs-dist/'+dir,out+dir,{recursive:true})
}
for(const [source,file] of [
  ['tesseract.js/dist/worker.min.js','worker.min.js'],
  ['tesseract.js/dist/worker.min.js.LICENSE.txt','worker.min.js.LICENSE.txt'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/LICENSE','LICENSE.txt'],
  ['@tesseract.js-data/tur/4.0.0_best_int/tur.traineddata.gz','tur.traineddata.gz']
])cpSync('node_modules/'+source,out+'ocr/'+file)
cpSync('static/art',out+'art',{recursive:true})
// Shared reader CSS references these images from the site root.
for(const file of readdirSync(out+'assets').filter(x=>x.endsWith('.css'))){
  const path=out+'assets/'+file
  writeFileSync(path,readFileSync(path,'utf8').replaceAll('url(/art/','url(../art/'))
}
const files=readdirSync(out,{recursive:true,withFileTypes:true}).filter(d=>d.isFile())
  .map(d=>d.parentPath.replaceAll('\\','/').replace(/\/$/,'')+'/'+d.name)
  .map(f=>f.slice(out.length)).sort()
const worker=readFileSync('studio/sw.js','utf8')
const hash=createHash('sha256').update(worker)
for(const f of files)hash.update(f).update(readFileSync(out+f))
writeFileSync(out+'sw.js','const VERSION="'+hash.digest('hex')+'", FILES='+JSON.stringify(files)+'\n'+worker)
