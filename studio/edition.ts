import latin from '@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2?inline'
import extended from '@fontsource-variable/source-serif-4/files/source-serif-4-latin-ext-wght-normal.woff2?inline'
import license from '@fontsource-variable/source-serif-4/LICENSE?raw'
import type {Book} from './editor'

export const imprint='Açık Kitaplık'
export const standard={font:'serif',align:'justify',indent:1.25,leading:1.55,spacing:0.15,size:100}
export const fonts=[
  {name:'serif',data:latin,range:'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122'},
  {name:'serif-ext',data:extended,range:'U+0100-0130,U+0132-0151,U+0154-024F,U+1E00-1EFF'}
]
export function bytes(data:string){
  return Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0))
}

export function editionStyle(s:Book['layout'],inline=false){
  const faces=fonts.map(f=>'@font-face{font-family:SourceSerif;src:url("'+
    (inline?f.data:f.name+'.woff2')+'") format("woff2");unicode-range:'+f.range+'}').join('\n')
  return faces+'\n'+`
    body{margin:5%;font-family:${s.font==='sans-serif'?'sans-serif':'SourceSerif,Georgia,serif'};font-size:${s.size}%;line-height:${s.leading}}
    .ak-title{text-align:center;margin:0 auto 3em;padding:12% 0 9%;page-break-after:always;break-after:page}
    .imprint,.genre{font:normal .78em/1.5 sans-serif;letter-spacing:.16em;text-transform:uppercase;text-align:center}
    .imprint{padding:1em 0;border-top:1px solid;border-bottom:1px solid}
    h1,h2,h3,.by{font-family:SourceSerif,Georgia,serif;text-align:center;line-height:1.25;page-break-after:avoid;break-after:avoid;overflow-wrap:anywhere}
    h1{font-size:2em;margin:1.6em 0 .55em}
    .by{font-size:1.25em;margin:0 0 3em}
    h2{font-size:1.55em;margin:2.5em 0 1.25em;page-break-before:always;break-before:page}
    h2:after{display:block;content:"";width:2.5em;margin:.85em auto 0;border-bottom:2px solid #c5693c}
    h3{font-size:1.15em;margin:1.35em 0 .8em}
    p{text-align:${s.align};text-indent:${s.indent}em;margin:${s.spacing}em 0;orphans:2;widows:2;hyphens:auto}
    h2+p,h3+p,header+p,.separator+p,p.by{ text-indent:0 }
    .separator{text-align:center;margin:1.5em auto;text-indent:0;letter-spacing:.35em;page-break-after:avoid}
    .verse{margin:1em 0 1em 1.5em}
    blockquote{margin:1.4em 8%;font-style:italic}
    aside,footer{font-size:.86em;line-height:1.45;border-top:1px solid;padding-top:.75em;margin-top:2em;overflow-wrap:anywhere}
    a{color:inherit}
    nav{margin:0 auto 3em;max-width:32em;page-break-after:always;break-after:page}
    nav h1{font-size:1.6em;margin:1.5em 0 1em}
    nav ol{padding-left:1.85em}
    nav li{padding:.45em 0 .45em .35em;border-bottom:1px solid #aaa;page-break-inside:avoid}
    nav a{display:block;font-size:.92em;text-decoration:none}
    nav a:hover,nav a:focus{text-decoration:underline}
    .cover{margin:0;padding:0;text-align:center}
    .cover img,.ak-cover{display:block;max-width:100%;max-height:96vh;width:auto;height:auto;margin:0 auto}
    ${inline?'body{max-width:36em;margin:0 auto;padding:2em 6% 5em}':'/* Copyright 2014 The Source Serif 4 Project Authors\n'+license+' */'}
  `
}

let last:{key:string;data:string}|undefined
export async function cover(book:Book){
  const {title,author,genre}=book
  const key=JSON.stringify([title,author,genre])
  if(last?.key===key)return last.data
  const family='"Source Serif 4 Variable",Georgia,serif'
  await Promise.all([document.fonts.load('600 80px '+family,title+author),document.fonts.load('600 30px "DM Sans Variable"',imprint+genre)])
  const canvas=document.createElement('canvas')
  canvas.width=1200
  canvas.height=1800
  const c=canvas.getContext('2d')!
  const ink='#123e3c',paper='#f9f1dd',copper='#c4542a'
  c.fillStyle=paper
  c.fillRect(0,0,1200,1800)
  c.strokeStyle=ink
  c.lineWidth=4
  c.strokeRect(53,53,1094,1694)
  c.lineWidth=1.5
  c.strokeRect(66,66,1068,1668)
  c.textAlign='center'
  c.textBaseline='middle'
  function label(s:string,y:number){
    c.font='600 29px "DM Sans Variable",sans-serif'
    c.letterSpacing='6px'
    c.fillStyle=ink
    c.fillText(s.toLocaleUpperCase('tr'),600,y,940)
    c.letterSpacing='0px'
  }
  function fit(s:string,y:number,size:number,height:number,weight:number){
    let rows:string[]=[]
    for(;size>=24;size-=2){
      c.font=weight+' '+size+'px '+family
      rows=[]
      let row=''
      for(const word of s.trim().split(/\s+/)){
        const next=row?row+' '+word:word
        if(row && c.measureText(next).width>960){rows.push(row);row=word}
        else row=next
      }
      rows.push(row)
      if(rows.length*size*1.14<=height && rows.every(r=>c.measureText(r).width<=960))break
    }
    rows.forEach((r,i)=>c.fillText(r,600,y+(i-(rows.length-1)/2)*size*1.14,960))
  }
  label(genre,181)
  c.fillStyle=copper
  c.fillRect(528,242,144,5)
  c.fillStyle=ink
  fit(title,580,122,535,600)
  c.fillStyle=copper
  fit(author,946,62,180,500)
  // A rising sun above a fan of open pages, shared across the collection.
  c.beginPath()
  c.arc(600,1310,143,0,2*Math.PI)
  c.fill()
  c.fillStyle=paper
  c.fillRect(360,1310,480,200)
  for(const sign of [-1,1]){
    c.save()
    c.translate(600,0)
    c.scale(sign,1)
    c.strokeStyle=ink
    c.lineWidth=6
    for(let i=0;i<12;i++){
      c.beginPath()
      c.moveTo(0,1430+9*i)
      c.bezierCurveTo(104,1335+10*i,233,1300+12*i,370,1300+14*i)
      c.stroke()
    }
    c.restore()
  }
  label(imprint,1644)
  const data=canvas.toDataURL('image/jpeg',.94)
  last={key,data}
  return data
}
