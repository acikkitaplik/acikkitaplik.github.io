import {getDocument,GlobalWorkerOptions,type PDFPageProxy} from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type {Worker as OCR} from 'tesseract.js'
import {classifyPages,positionedLines,textLines,type Sheet} from './pdf-layout'

GlobalWorkerOptions.workerSrc=worker
const url=(path:string)=>new URL(path,document.baseURI).href
async function open(file:File){
  return getDocument({data:await file.arrayBuffer(),cMapUrl:url('cmaps/'),cMapPacked:true,
    standardFontDataUrl:url('standard_fonts/'),wasmUrl:url('wasm/'),maxImageSize:32000000})
}
async function render(page:PDFPageProxy,width:number){
  const size=page.getViewport({scale:1})
  const viewport=page.getViewport({scale:Math.min(width/size.width,3200/size.height)})
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(viewport.width)
  canvas.height=Math.ceil(viewport.height)
  await page.render({canvas,viewport}).promise
  return canvas
}
export async function pdfImage(file:File,n:number){
  const task=await open(file)
  try{
    const doc=await task.promise
    const canvas=await render(await doc.getPage(n),1250)
    return canvas.toDataURL('image/jpeg',0.86)
  }finally{await task.destroy()}
}
export async function readPdf(file:File,force:boolean,progress:(s:string)=>void){
  const task=await open(file)
  let ocr:OCR|undefined
  const sheets:Sheet[]=[]
  try{
    const doc=await task.promise
    if(doc.numPages>1000)throw Error('PDF sınırı 1000 sayfa.')
    for(let n=1;n<=doc.numPages;n++){
      progress('Sayfa '+n+' / '+doc.numPages)
      const page=await doc.getPage(n)
      const items=force?[]:(await page.getTextContent()).items.filter(t=>'str' in t)
      let lines=positionedLines(items,page.view[1],page.view[3])
      let confidence:number|null=null
      if(!lines.length){
        progress('Türkçe OCR · '+n+' / '+doc.numPages)
        if(!ocr){
          const {createWorker}=await import('tesseract.js')
          ocr=await createWorker('tur',1,{workerPath:url('ocr/worker.min.js'),workerBlobURL:false,
            corePath:url('ocr/tesseract-core-lstm.wasm.js'),langPath:url('ocr'),cacheMethod:'none'})
        }
        const result=await ocr.recognize(await render(page,1700))
        lines=textLines(result.data.text)
        confidence=result.data.confidence
      }
      sheets.push({lines,confidence})
      page.cleanup()
    }
    return classifyPages(sheets)
  }finally{await ocr?.terminate();await task.destroy()}
}
