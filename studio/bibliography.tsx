import {metadataIssue,type Bibliography,type Edition} from '../src/bibliography'

export function Editions({book,change}:{book:Bibliography;change:(patch:Bibliography)=>void}){
  const all=book.editions??[]
  const edit=(i:number,patch:Partial<Edition>)=>change({editions:all.map((e,j)=>i===j?{...e,...patch}:e)})
  const issue=metadataIssue(book,true)
  return <section className="panel form">
    <h2>Yayın künyesi</h2>
    <label>Eserin ilk yayın yılı<input inputMode="numeric" maxLength={4} value={book.firstYear??''} onChange={e=>change({firstYear:e.target.value})}/></label>
    <label>Açık Kitaplık dijital yayın yılı<input inputMode="numeric" maxLength={4} value={book.publicationYear??''} placeholder={String(new Date().getFullYear())} onChange={e=>change({publicationYear:e.target.value})}/></label>
    <label>Bu EPUB’a atanmış ISBN-13 (varsa)<input value={book.epubIsbn??''} maxLength={22} onChange={e=>change({epubIsbn:e.target.value})}/></label>
    <p>ISBN ve baskı bilgileri editörde kalır. Kaynak baskıyı ancak metni o baskıdan aldıysanız seçin.</p>
    {all.map((edition,i)=><fieldset className="form" key={i}>
      <legend>Baskı {i+1}</legend>
      <label>Yayınevi<input maxLength={200} value={edition.publisher} onChange={e=>edit(i,{publisher:e.target.value})}/></label>
      <label>Basım yılı<input inputMode="numeric" maxLength={4} value={edition.year} onChange={e=>edit(i,{year:e.target.value})}/></label>
      <label>ISBN<input maxLength={22} value={edition.isbn} onChange={e=>edit(i,{isbn:e.target.value})}/></label>
      <label>Katalog bağlantısı<input type="url" maxLength={1500} value={edition.url} onChange={e=>edit(i,{url:e.target.value})}/></label>
      <label>Baskı türü<select value={edition.role} onChange={e=>edit(i,{role:e.target.value as Edition['role']})}>
        <option value="reference">Diğer baskı</option><option value="source">Metnin alındığı baskı</option>
      </select></label>
      <button className="btn" onClick={()=>change({editions:all.filter((_,j)=>j!==i)})}>Baskıyı kaldır</button>
    </fieldset>)}
    <button className="btn" onClick={()=>change({editions:[...all,{publisher:'',year:'',isbn:'',url:'',role:'reference'}]})}>Baskı ekle</button>
    {issue&&<span className="pending">{issue}</span>}
  </section>
}
