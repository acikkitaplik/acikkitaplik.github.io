import {ArrowLeft,BookOpen,Bookmark,Check,Download} from 'lucide-react'
import type {Bibliography} from './bibliography'
import {ReportError} from './report-error'

export type BookEntry=Bibliography & {
  id:string; rev:number; title:string; author:string; genre:string;
  slug?:string; cover?:boolean; words?:number; workId?:string; pdf?:boolean
}
export const workKey=(b:BookEntry)=>b.workId || b.author.trim()+'|'+b.title.trim()
export const bookLink=(b:BookEntry)=>'#/kitap/'+encodeURIComponent(b.slug||b.id)
const people:Record<string,{slug:string;dates:string;bio:string;url:string;free:number}>={
  'Ahmet Refik Altınay':{
    slug:'ahmet-refik-altinay',dates:'ö. 1937',free:2008,
    bio:'İstanbul’da doğdu. Tarih öğretmenliği yaptı ve Osmanlı arşivlerinde çalıştı. Sokollu Mehmet Paşa ve Kanije Gazileri’nde Osmanlı tarihinden olayları genç okurlar için hikâye etti.',
    url:'https://islamansiklopedisi.org.tr/ahmed-refik-altinay'
  },
  'Ahmet Ağaoğlu':{
    slug:'ahmet-agaoglu',dates:'1869–1939',free:2010,
    bio:'Şuşa’da doğdu. Gazetecilik ve milletvekilliği yaptı. Devlet ve Fert’te bireysel özgürlükler ve devletin yetkileri üzerine Kadro dergisi yazarlarıyla yürüttüğü tartışmaları bir araya getirdi.',
    url:'https://islamansiklopedisi.org.tr/agaoglu-ahmet'
  },
  'Ahmet Haşim':{
    slug:'ahmet-hasim',dates:'1887–1933',free:2004,
    bio:'Bağdat’ta doğdu. Şiirlerinde renk ve ses üzerinde durdu. Bize Göre’de İstanbul’un gündelik hayatını, Frankfurt Seyahatnamesi’nde tedavi için gittiği Almanya’da gördüklerini anlattı.',
    url:'https://islamansiklopedisi.org.tr/ahmed-hasim'
  },
  'Orhan Veli Kanık':{
    slug:'orhan-veli-kanik',dates:'1914–1950',free:2021,
    bio:'İstanbul’da doğdu. Melih Cevdet Anday ve Oktay Rifat’la birlikte Garip’i yayımladı. Şiirlerinde sokakta duyulan konuşmalara, İstanbul’un seslerine ve geçim derdine yer verdi.',
    url:'https://islamansiklopedisi.org.tr/kanik-orhan-veli'
  },
  'Mehmet Emin Yurdakul':{
    slug:'mehmet-emin-yurdakul',dates:'1869–1944',free:2015,
    bio:'İstanbul’da doğdu. Hece ölçüsüyle yazdığı şiirlerde gündelik konuşmanın sesine yer verdi. Türk Sazı’nda çiftçilerin, işçilerin ve çocukların hayatlarını anlattı.',
    url:'https://islamansiklopedisi.org.tr/yurdakul-mehmet-emin'
  },
  'Süleyman Nazif':{
    slug:'suleyman-nazif',dates:'1869–1927',free:1998,
    bio:'Diyarbakır’da doğdu. Şiir, deneme ve gazete yazıları kaleme aldı. Bağdat ve Musul’da valilik yaptı. Fırâk-ı Irak’ta Bağdat’ın işgalini şiir ve düzyazıyla anlattı.',
    url:'https://islamansiklopedisi.org.tr/suleyman-nazif'
  },
  'Ömer Seyfettin':{
    slug:'omer-seyfettin',dates:'1884–1920',free:1991,
    bio:'Gönen’de doğdu. Askerlik yıllarında Balkanlar’da yaşadıkları, öykülerinin önemli kaynaklarından biri oldu. Genç Kalemler dergisinde savunduğu sade Türkçeyi çocukluk anılarını ve tarihî olayları anlatırken de kullandı.',
    url:'https://teis.yesevi.edu.tr/madde-detay/omer-seyfettin'
  },
  'Sabahattin Ali':{
    slug:'sabahattin-ali',dates:'1907–1948',free:2019,
    bio:'Eğridere’de doğdu. Öğretmenlik ve çevirmenlik yaptı. Kuyucaklı Yusuf’ta bir kasabanın toplumsal ilişkilerini, Kürk Mantolu Madonna’da bir defterin sayfaları arasından Raif Efendi’nin iç dünyasını anlattı. Romanlarının yanı sıra öykü, şiir ve tiyatro eserleri yazdı.',
    url:'https://teis.yesevi.edu.tr/madde-detay/sabahattin-ali/esref'
  }
}
export const authorKey=(name:string)=>people[name]?.slug||encodeURIComponent(name)
export const authorLink=(name:string)=>'#/yazar/'+authorKey(name)
export function AuthorBio({name}:{name:string}){
  const p=people[name]
  return <section className="author-intro">
    <a className="return" href="#/yazarlar"><ArrowLeft size={17}/> Yazarlar</a>
    <h1>{name}</h1>
    {p&&<><div className="eyebrow">{p.dates}</div><p>{p.bio}</p>
      <a className="ref" href={p.url}>Yazarın biyografisini oku ↗</a></>}
  </section>
}
export function Cover({book:b}:{book:BookEntry}){
  return b.cover?<div className="cover jacket"><img loading="lazy" alt="" src={'./covers/'+b.id+'.jpg'}/></div>:
    <div className="cover custom"><BookOpen/><b>{b.title}</b><span>{b.author}</span></div>
}
export function BookPage({book,files,saved,toggle}:{book:BookEntry;files:BookEntry[];saved:boolean;toggle:()=>void}){
  const author=people[book.author]
  return <article className="work-page">
    <a className="return" href="#/"><ArrowLeft size={17}/> Kütüphane</a>
    <div className="volume">
      <div><Cover book={book}/></div>
      <div>
        <div className="eyebrow">{book.genre} · Türkçe</div>
        <h1>{book.title}</h1>
        <a className="writer" href={authorLink(book.author)}>{book.author} ↗</a>
        <div className="actions book-actions">
          <button className="btn" onClick={toggle}>{saved?<><Check/> Listemde</>:<><Bookmark/> Listeme ekle</>}</button>
          <ReportError title={book.title} />
        </div>
        <section>
          <h2>Dijital baskılar</h2>
          {files.map(f=><div className="digital" key={f.id}>
            <div><strong>Dijital baskı {f.publicationYear}</strong>
              <small>EPUB 3{f.pdf?' · PDF':''} · Sürüm {f.rev}{f.words?' · '+f.words.toLocaleString('tr')+' kelime':''}</small></div>
            <div className="actions">
              <a className="btn primary" href={'#/oku/'+f.id}><BookOpen/>Oku</a>
              <a className="btn" download={f.title+'.epub'} href={'./books/'+f.id+'-'+f.rev+'.epub'}><Download/>EPUB indir</a>
              {f.pdf&&<a className="btn" download={f.title+'.pdf'} href={'./books/'+f.id+'-'+f.rev+'.pdf'}><Download/>PDF indir</a>}
            </div>
          </div>)}
        </section>
        <section><h2>Yazar hakkında</h2>
          {author&&<p>{author.bio}</p>}
          <a className="ref" href={authorLink(book.author)}>{book.author} · Tüm eserleri →</a>
        </section>
      </div>
    </div>
  </article>
}
