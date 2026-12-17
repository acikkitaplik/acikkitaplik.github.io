import {metadataIssue} from '../src/bibliography'
import {bytes,cover,editionStyle,fonts,imprint} from './edition'
import {strFromU8,strToU8,unzipSync,zipSync,type Zippable} from 'fflate'
import {assess,included} from './review'
import type {Book,Block,Page} from './editor'

const epubNS='http://www.idpf.org/2007/ops'
const tags:Record<string,Block['kind']>={h1:'chapter',h2:'chapter',h3:'sub',h4:'sub',p:'body',li:'body',blockquote:'quote',aside:'note',pre:'verse',footer:'running'}
function paragraphs(root:Element){
  const blocks:Block[]=[]
  let buf=''
  function flush(kind:Block['kind']){
    const text=buf.replace(/\s+/g,' ').trim()
    if(text)blocks.push({kind,text,omit:false})
    buf=''
  }
  function walk(el:Element,parent:Block['kind'],depth:number){
    if(depth>100)throw Error('EPUB içeriği çok derin.')
    const tag=el.localName.toLowerCase()
    if((tag==='header' && el.classList.contains('ak-title')) || el.classList.contains('ak-colophon'))return
    if(['script','style','iframe','object','svg','math','img','audio','video','nav'].includes(tag))return
    if(tag==='br'){buf+=' ';return}
    const types=(el.getAttributeNS(epubNS,'type')||el.getAttribute('role')||'').split(/\s+/)
    let kind=parent
    if(types.some(t=>/^(doc-)?(footnote|endnote)s?$/.test(t))||tag==='aside')kind='note'
    else if(!['note','preface','cover','quote'].includes(parent)){
      if(types.includes('cover'))kind='cover'
      else if(types.some(t=>['preface','foreword'].includes(t)))kind='preface'
      else if(Object.hasOwn(tags,tag))kind=tags[tag]
    }
    const separate=kind!==parent||Object.hasOwn(tags,tag)||['section','div','article'].includes(tag)
    if(separate)flush(parent)
    for(const node of el.childNodes){
      if(node.nodeType===Node.TEXT_NODE)buf+=node.textContent
      else if(node instanceof Element)walk(node,kind,depth+1)
    }
    if(separate)flush(kind)
  }
  walk(root,'body',0)
  flush('body')
  return blocks
}
export async function readEpub(file:File){
  let remaining=32*1024*1024
  const files=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{
    if(!/\.(xml|opf|xhtml|html|htm)$/i.test(f.name)&&f.name!=='mimetype')return false
    if(f.originalSize>8*1024*1024||(remaining-=f.originalSize)<0)throw Error('EPUB metni çok büyük.')
    return true
  }})
  if(!files.mimetype||strFromU8(files.mimetype).trim()!=='application/epub+zip')throw Error('Geçersiz EPUB.')
  const xml=(path:string)=>{
    if(!files[path])throw Error('EPUB bileşeni eksik · '+path)
    const text=strFromU8(files[path])
    if(/<!ENTITY/i.test(text))throw Error('Harici XML öğelerine izin verilmiyor.')
    const doc=new DOMParser().parseFromString(text,'application/xml')
    if(doc.querySelector('parsererror'))throw Error('EPUB XML hatası · '+path)
    return doc
  }
  const opf=xml('META-INF/container.xml').getElementsByTagNameNS('*','rootfile')[0]?.getAttribute('full-path')
  if(!opf)throw Error('EPUB paket bilgisi bulunamadı.')
  const doc=xml(opf)
  const items=new Map([...doc.getElementsByTagNameNS('*','item')].map(el=>[el.id,el]))
  const pages:Page[]=[]
  let spineBudget=32*1024*1024
  for(const ref of doc.getElementsByTagNameNS('*','itemref')){
    const item=items.get(ref.getAttribute('idref')||'')
    if(item?.getAttribute('media-type')!=='application/xhtml+xml')continue
    const path=new URL(item.getAttribute('href')||'',new URL(opf,'https://epub.invalid/'))
    const name=decodeURIComponent(path.pathname.slice(1))
    spineBudget-=files[name]?.length??0
    if(pages.length>=1000||spineBudget<0)throw Error('EPUB sayfa veya metin sınırını aşıyor.')
    const body=xml(name).getElementsByTagNameNS('*','body')[0]
    if(!body)continue
    const blocks=paragraphs(body)
    if(blocks.length)pages.push({blocks,reviewed:false,ocr:false,confidence:null})
  }
  if(!pages.length)throw Error('EPUB içinde okunabilir metin bulunamadı.')
  return pages
}
const escape=(s:string)=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const marker=/\[\d{1,3}\]|[¹²³⁴⁵⁶⁷⁸⁹⁰]+/g
async function render(book:Book){
  const parts:{kind:Block['kind'];id:string;text:string}[]=[]
  book.pages.forEach((page,n)=>{
    const notes=new Map<string,string|null>()
    page.blocks.forEach((b,i)=>{
      if(b.kind!=='note')return
      const m=b.text.trim().match(/^(?:\[\d{1,3}\]|[¹²³⁴⁵⁶⁷⁸⁹⁰]+)/)?.[0]
      if(m)notes.set(m,!notes.has(m)&&included(b,book)?'n'+n+'-'+i:null)
    })
    page.blocks.forEach((b,i)=>{
      if(!included(b,book))return
      let text=escape(b.text.trim())
      if(b.kind!=='note')text=text.replace(marker,m=>{
        if(!notes.has(m))return m
        const id=notes.get(m)
        return id?'<a epub:type="noteref" href="#'+id+'">'+m+'</a>':''
      })
      const last=parts.at(-1)
      if(b.kind==='join'&&last?.kind==='body'){
        last.text=(last.text.endsWith('-')?last.text.slice(0,-1):last.text+' ')+text
      }else parts.push({kind:b.kind,id:b.kind==='note'?'n'+n+'-'+i:'b'+n+'-'+i,text})
    })
  })
  if(!parts.length)throw Error('Çıktıda metin kalmadı.')
  const title=escape(book.title)
  const toc:string[]=[]
  const links=(id:string,t:string)=>'<li><a href="text.xhtml#'+id+'">'+t+'</a></li>'
  const coverImage=await cover(book)
  let body=''
  const titlePage='<header class="ak-title" epub:type="titlepage"><div class="imprint">'+imprint+
    '</div><h1 id="title">'+title+'</h1><p class="by">'+escape(book.author)+
    '</p><div class="genre">'+escape(book.genre)+'</div></header>'
  for(const {kind,id,text} of parts){
    const tag=kind==='chapter'?'h2':kind==='sub'?'h3':kind==='quote'?'blockquote':kind==='note'?'aside':kind==='verse'?'div':'p'
    if(kind==='chapter')toc.push(links(id,text.replace(/<[^>]+>/g,'')))
    const style=/^(?:\*\s*){2,}$|^⁂$/.test(text)?'separator':kind
    body+='<'+tag+' id="'+id+'" class="'+style+'"'+(kind==='note'?' epub:type="footnote"':'')+'>'+text.replaceAll('\n','<br/>')+'</'+tag+'>'
  }
  if(!toc.length)toc.push(links(parts[0].id,title))
  const css=editionStyle(book.layout)
  function html(content:string,head:string){
    return '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="'+epubNS+'" lang="tr" xml:lang="tr"><head><title>'+title+'</title>'+head+'</head><body>'+content+'</body></html>'
  }
  const link='<link rel="stylesheet" type="text/css" href="style.css"/>'
  const alt=title+' — '+escape(book.author)
  const page=html('<div epub:type="cover"><img alt="'+alt.replaceAll('"','&quot;')+'" src="cover.jpg"/></div>',link)
    .replace('<body>','<body class="cover">')
  const contents='<nav epub:type="toc" id="toc"><h1 id="contents">İçindekiler</h1><ol>'+toc.join('')+'</ol></nav>'
  const showContents=toc.length>1
  const preview='<img class="ak-cover" alt="Kitap kapağı" src="'+coverImage+'"/>'+titlePage+
    (showContents?contents.replaceAll('href="text.xhtml#','href="#'):'')+body
  return {css,title,coverImage,page,showContents,titlePage:html(titlePage,link),
    proof:'<!DOCTYPE html>'+html(preview,'<meta charset="utf-8"/><style>'+editionStyle(book.layout,true)+'</style>'),
    text:html(body,link),nav:html(contents,link)}
}
export const proof=async (book:Book)=>(await render(book)).proof
const xml='<?xml version="1.0" encoding="utf-8"?>'
export async function createEdition(book:Book,id:string,rev:number,bundle=false){
  if(!book.title.trim()||!book.author.trim())throw Error('Kitap adı ve yazar gerekli.')
  const issue=metadataIssue(book,bundle)
  if(issue)throw Error(issue)
  if(bundle&&(!book.source.trim()||book.pages.some(p=>!p.reviewed)||assess(book.rights,book.pages,book).some(c=>c.issue)))
    throw Error('Önce sayfa ve hak incelemesini tamamlayın.')
  const r=await render(book)
  const publicationYear=book.publicationYear||String(new Date().getFullYear())
  const ident='urn:uuid:'+id
  const opf=xml+'<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">'+
    '<dc:identifier id="id">'+ident+'</dc:identifier><dc:title>'+r.title+'</dc:title><dc:creator>'+escape(book.author)+'</dc:creator><dc:language>tr</dc:language>'+
    '<dc:date>'+publicationYear+'</dc:date>'+
    (/CC BY-SA/i.test(book.source)?'<dc:rights>'+escape(book.source.replace(/^Vikikaynak katkıda bulunanları · /,'Vikikaynak · '))+'</dc:rights>':'')+
    '<dc:publisher>'+imprint+'</dc:publisher><dc:subject>'+escape(book.genre)+'</dc:subject>'+
    '<meta property="dcterms:modified">'+new Date().toISOString().slice(0,19)+'Z</meta></metadata><manifest>'+
    '<item id="cover-image" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>'+
    '<item id="cover-page" href="cover.xhtml" media-type="application/xhtml+xml"/>'+
    fonts.map(f=>'<item id="'+f.name+'" href="'+f.name+'.woff2" media-type="font/woff2"/>').join('')+
    '<item id="title-page" href="title.xhtml" media-type="application/xhtml+xml"/>'+
    '<item id="nav" properties="nav" href="nav.xhtml" media-type="application/xhtml+xml"/><item id="main" href="text.xhtml" media-type="application/xhtml+xml"/>'+
    '<item id="style" href="style.css" media-type="text/css"/></manifest><spine><itemref idref="cover-page"/><itemref idref="title-page"/>'+
    (r.showContents?'<itemref idref="nav"/>':'')+
    '<itemref idref="main"/></spine></package>'
  const files:Zippable={
    mimetype:[strToU8('application/epub+zip'),{level:0}],
    'META-INF/container.xml':strToU8(xml+'<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
    'EPUB/cover.jpg':bytes(r.coverImage),'EPUB/cover.xhtml':strToU8(xml+r.page),
    'EPUB/title.xhtml':strToU8(xml+r.titlePage),
    'EPUB/book.opf':strToU8(opf),'EPUB/nav.xhtml':strToU8(xml+r.nav),'EPUB/text.xhtml':strToU8(xml+r.text),'EPUB/style.css':strToU8(r.css)
  }
  for(const f of fonts)files['EPUB/'+f.name+'.woff2']=bytes(f.data)
  const archive=zipSync(files)
  const base=id+'-'+rev
  const {title,author,genre,source}=book
  const data=bundle?zipSync({[base+'.epub']:archive,[base+'.html']:strToU8(r.proof),
    'entry.json':strToU8(JSON.stringify({id,rev,title,author,genre,source,publicationYear},null,2))}):archive
  return {data,html:r.proof,cover:r.coverImage}
}
export async function exportBook(book:Book,id:string,rev:number,bundle=false){
  const {data}=await createEdition(book,id,rev,bundle)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([new Uint8Array(data)],{type:bundle?'application/zip':'application/epub+zip'}))
  a.download=book.title+(bundle?'-yayin.zip':'.epub')
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),20000)
}
