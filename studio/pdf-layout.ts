import type {Block,Page} from './editor'

type Run = {str:string; transform:number[]; height:number; width:number; hasEOL:boolean}
type Line = {text:string; x:number; y:number; size:number; initial?:boolean; edge?:string}
export type Sheet = {lines:Line[]; confidence:number|null}

export function textLines(text:string):Line[]{
  return text.normalize('NFC').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
    .map(text=>({text,x:0,y:0,size:0}))
}

// PDF stream order need not match visual order. Only move large, isolated
// capitals next to a smaller lowercase line touching their right edge.
export function positionedLines(items:Run[], bottom:number, top:number):Line[]{
  const lines:Line[]=[]
  let line:Line|undefined, end=0
  for(const t of items){
    const [x,y]=t.transform.slice(4)
    if(t.str.trim()){
      if(!line || Math.abs(line.y-y)>Math.max(3,t.height*.55)){
        line={text:'',x,y,size:t.height}
        lines.push(line)
      }else if(x-end>t.height*.16 && !line.text.endsWith(' '))line.text+=' '
      line.text+=t.str
    }else if(line && t.str)line.text+=' '
    end=x+t.width
    if(t.hasEOL)line=undefined
  }
  const sizes=lines.map(l=>l.size).sort((a,b)=>a-b)
  const typical=sizes[Math.floor(sizes.length/2)]
  for(const l of lines){
    l.text=l.text.trim().normalize('NFC')
    const position=(l.y-bottom)/(top-bottom)
    if(position<.12 || position>.88)l.edge=position<.12?'bottom':'top'
  }
  for(const cap of items){
    const letter=cap.str.trim()
    if(cap.height<typical*1.7 || !/^\p{Lu}$/u.test(letter))continue
    const [x,y]=cap.transform.slice(4)
    const glyph=lines.find(l=>l.x===x && l.y===y && l.text===letter)
    if(!glyph)continue
    const right=x+cap.width
    const adjacent=lines.filter(l=>l.size>0 && l.size*1.7<cap.height &&
      l.x>=right-l.size*.25 && l.x<=right+l.size*.85 &&
      l.y>=y-l.size*.6 && l.y<=y+cap.height-l.size*.55)
    const first=adjacent.sort((a,b)=>b.y-a.y)[0]
    if(!first || first.initial || !/^\p{Ll}/u.test(first.text) || first.y-y<first.size*.45)continue
    first.text=letter+first.text
    first.initial=true
    glyph.text=''
  }
  return lines.filter(l=>l.text)
}

const separator=/^(?:\*\s*){2,}$|^⁂$/
const folio=/^[-–—•\s]*\d{1,5}[-–—•\s]*$/
function signature(line:Line){
  if(!line.edge || line.text.length>100 || separator.test(line.text))return ''
  const key=line.text.replace(/^\d{1,5}(?=\s|[•–—-])|(?<=[\s•–—-])\d{1,5}$/g,'#')
  return line.edge+':'+key.replace(/\s+/g,' ')
}

export function classifyPages(sheets:Sheet[]):Page[]{
  // Count once per page before merging prose, including alternating left/right folios.
  const counts=new Map<string,number>()
  for(const {lines} of sheets){
    for(const key of new Set(lines.map(signature)))if(key)counts.set(key,(counts.get(key)??0)+1)
  }
  return sheets.map(({lines,confidence})=>{
    const blocks:Block[]=[]
    let preface=false
    for(const [i,l] of lines.entries()){
      const {text}=l
      const lower=text.toLocaleLowerCase('tr')
      const key=signature(l)
      const repeated=(counts.get(key)??0)>=3
      const number=folio.test(text) && (!!l.edge || !i || i===lines.length-1)
      const rule=separator.test(text)
      let kind:Block['kind']='body'
      if(number || repeated)kind='running'
      else if(rule)kind='body'
      else if(/^(ön\s*söz|sunuş|mukaddime|takdim|yayıncıdan)[:.]?$/u.test(lower)){
        kind='preface'
        preface=true
      }else if(/^(?:\S+\s+)?(?:bölüm|fasıl|kısım)(?:\s.*)?$/u.test(lower)){
        const hasSubsections=lines.slice(i+1,i+4).some(row=>/^[IVXLC]+\.?$/.test(row.text))
        kind=lower.endsWith('fasıl') && hasSubsections?'sub':'chapter'
        preface=false
      }else if(/^(?:\[\d{1,3}\]|[¹²³⁴⁵⁶⁷⁸⁹⁰]+|\*{1,3}(?!\*))\s*\S/.test(text) ||
        (i>=.6*(lines.length-1) && /^(?:\(\d+\)|\d+[.)])\s+\S/.test(text) && !/\.{3,}\s*\d+$/.test(text)))kind='note'
      else if(preface)kind='preface'
      else if(text.length<75 && text===text.toLocaleUpperCase('tr') && /^\p{Lu}/u.test(text)){
        if(/^[IVXLC]{1,6}\.?$/.test(text))kind='sub'
        else if(text.length>2)kind=blocks.at(-1)?.kind==='chapter'?'sub':'chapter'
      }
      const prev=blocks.at(-1)
      if(prev && !rule && !l.initial && !separator.test(prev.text) &&
        (kind==='body'||kind==='preface') && (prev.kind===kind||prev.kind==='note') &&
        !/[.!?…:”»]$/.test(prev.text) && !/^[-—–‒]/.test(text)){
        prev.text=(prev.text.endsWith('-')?prev.text.slice(0,-1):prev.text+' ')+text
      }else{
        const omit=kind==='running' && !!l.edge && (number || (repeated && key.includes('#')))
        blocks.push({kind,text,omit})
      }
    }
    return {blocks,ocr:confidence!==null,confidence,reviewed:false}
  })
}
