export type Edition = {
  publisher:string
  year:string
  isbn:string
  url:string
  title?:string
  role:'source'|'reference'
}
export type Bibliography = {
  editions?:Edition[]
  epubIsbn?:string
  publicationYear?:string
  firstYear?:string
}
export function isbn13(raw:string){
  const code=raw.replace(/[-\s]/g,'').toUpperCase()
  let base=code.slice(0,12)
  if(/^\d{9}[\dX]$/.test(code)){
    if([...code].reduce((s,c,i)=>s+(c==='X'?10:Number(c))*(10-i),0)%11)return ''
    base='978'+code.slice(0,9)
  }else if(!/^97[89]\d{10}$/.test(code))return ''
  const sum=[...base].reduce((s,c,i)=>s+Number(c)*(i%2?3:1),0)
  const result=base+(10-sum%10)%10
  return code.length===10 || code===result ? result : ''
}
export function metadataIssue(b:Bibliography,release=false){
  const editions=b.editions??[]
  if(release && !editions.length)return 'En az bir ISBN’li baskı ekleyin.'
  const ids=new Set<string>()
  const year=(y:string)=>/^[12]\d{3}$/.test(y) && +y<=new Date().getFullYear()
  if(b.firstYear && !year(b.firstYear))return 'İlk yayın yılını kontrol edin.'
  if(b.publicationYear && !year(b.publicationYear))return 'Dijital yayın yılını kontrol edin.'
  for(const e of editions){
    const id=isbn13(e.isbn)
    if(!id)return 'Baskı ISBN’si geçersiz.'
    if(!e.publisher.trim()||!year(e.year))return 'Her baskı için yayınevi ve yıl girin.'
    if(e.url && !/^https?:\/\/\S+$/i.test(e.url))return 'Katalog bağlantısını kontrol edin.'
    const pair=id+'-'+e.year
    if(ids.has(pair))return 'Bu ISBN ve yıl zaten kayıtlı.'
    ids.add(pair)
  }
  if(b.epubIsbn){
    const id=isbn13(b.epubIsbn)
    if(!id || b.epubIsbn.replace(/[-\s]/g,'').length!==13)return 'Dijital ISBN için geçerli bir ISBN-13 girin.'
    if(editions.some(e=>isbn13(e.isbn)===id))return 'Basılı baskının ISBN’si yeni EPUB için kullanılamaz.'
  }
  return ''
}
