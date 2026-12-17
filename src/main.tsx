import { createRoot } from 'react-dom/client'
import { useState, useEffect } from 'react'
import {
  ArrowDownAZ,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  Download,
  FilePenLine,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Brand } from './shared'
import {BookPage,Cover,AuthorBio,workKey,authorLink,authorKey,bookLink,type BookEntry as Item} from './details'
import { Reader } from './reader'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/source-serif-4'
import '@fontsource-variable/source-serif-4/wght-italic.css'
import './styles.css'

const repository = 'https://github.com/acikkitaplik/acikkitaplik.github.io'

const norm = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('ı', 'i')
    .replaceAll('-', ' ')
function Library({route,id}:{route:string;id?:string}) {
  const [books, setBooks] = useState<Item[]>([])
  const [q, query] = useState('')
  const [genre, filter] = useState('')
  const [sort, order] = useState('')
  const [list, view] = useState(false)
  const [loaded,ready]=useState(false)
  const works=books.filter((b,i)=>books.findIndex(other=>workKey(other)===workKey(b))===i)
  const selected=route==='kitap'?books.find(b=>b.id===id||b.slug===id):undefined
  const person=route==='yazar'?books.find(b=>authorKey(b.author)===id)?.author:undefined
  useEffect(()=>{
    document.title=[selected?.title||person,'Açık Kitaplık'].filter(Boolean).join(' · ')
  },[selected,person])
  const [error, setError] = useState('')
  const [saved, update] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem('acik-saved') || '[]'),
  )
  const fav = route === 'liste'
  const authors = route === 'yazarlar'
  const about = route === 'hakkinda'
  useEffect(() => {
    fetch('./books/catalog.json', {cache:'no-cache'})
      .then((r) => {
        if(!r.ok) throw new Error()
        return r.json()
      })
      .then((data) => {setBooks(data);ready(true)})
      .catch(() => setError('Kitap kataloğu yüklenemedi.'))
  }, [])
  function toggle(id: string) {
    const a = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]
    update(a)
    localStorage.setItem('acik-saved', JSON.stringify(a))
  }
  const shown = works.filter(
    (b) =>
      (!person || b.author===person) &&
      (!fav || saved.includes(b.id)) &&
      (person || !genre || b.genre === genre) &&
      (person || fav || norm(b.title+' '+b.author).includes(norm(q.trim()))),
  )
  if (sort === 'title' || sort === 'author') shown.sort((a, b) => a[sort].localeCompare(b[sort], 'tr'))
  function saveButton(b: Item) {
    const on = saved.includes(b.id)
    return (
      <button
        title={on ? 'Listemden çıkar' : 'Listeme ekle'}
        aria-pressed={on}
        className="icon bookmark"
        onClick={() => toggle(b.id)}
      >
        <Bookmark fill={on ? 'currentColor' : 'none'} />
      </button>
    )
  }
  return (
    <>
      <header className="site">
        <div className="wrap bar">
          <Brand />
          <nav>
            <a className={!authors && !fav && !about ? 'active' : ''} href="#/">
              Kütüphane
            </a>
            <a className={authors ? 'active' : ''} href="#/yazarlar">
              Yazarlar
            </a>
            <a className={about ? 'active' : ''} href="#/hakkinda">
              Hakkında
            </a>
          </nav>
          <div className="end">
            <a className="btn" href="./editor/">
              <FilePenLine aria-hidden="true" />
              Editör
            </a>
            <a className={'btn primary saved ' + (fav ? 'active' : '')} href="#/liste" aria-label="Okuma listem">
              <Bookmark />
              <span>Okuma listem</span>
            </a>
          </div>
        </div>
      </header>
      {!fav && !authors && !about && route!=='kitap' && route!=='yazar' && (
        <section className="hero">
          <div className="scene" />
          <div className="wrap">
            <h1>
              Türkçe klasikler,
              <br />
              <i>herkese açık.</i>
            </h1>
            <p>Telif süresi dolmuş Türkçe eserleri keşfet, ücretsiz oku.</p>
            <label className="search">
              <Search />
              <input
                type="search"
                placeholder="Kitap veya yazar ara..."
                value={q}
                onChange={(e) => query(e.target.value)}
              />
              {q && (
                <button className="icon" aria-label="Aramayı temizle" onClick={() => query('')}>
                  <X />
                </button>
              )}
            </label>
          </div>
        </section>
      )}
      <main className="wrap catalog">
        {error && <p role="alert">{error}</p>}
        {route==='kitap' ? (selected?
          <BookPage book={selected} files={books.filter(b=>workKey(b)===workKey(selected))}
            saved={saved.includes(selected.id)} toggle={()=>toggle(selected.id)}/>:
          loaded?<p>Eser bulunamadı.</p>:null
        ) : route==='yazar' && !person ? (loaded?<p>Yazar bulunamadı.</p>:null) : authors ? (
          <>
            <h2>Yazarlar</h2>
            <div className="authors">
              {[...new Set(books.map((b) => b.author))]
                .sort((a, b) => a.localeCompare(b, 'tr'))
                .map((a) => (
                  <a className="panel" key={a} href={authorLink(a)}>
                    {a}
                    <span>{works.filter(b=>b.author===a).length} eser <ArrowUpRight /></span>
                  </a>
                ))}
            </div>
          </>
        ) : about ? (
          <section className="about">
            <h2>Açık Kitaplık hakkında</h2>
            <p>
              Türkçe edebiyatın telif süresi dolmuş eserlerini okunaklı dijital kitaplar hâlinde erişime
              açmayı amaçlıyoruz.
            </p>
            <h3>Kütüphane</h3>
            <p>
              Açık Kitaplık yayınlarını
              tarayıcıda okuyabilir veya EPUB olarak indirebilirsin. Okuma listen bu tarayıcıda saklanır.
            </p>
            <h3>Açık kaynak</h3>
            <p>
              <a href={repository}>Kaynak kodu GitHub’da inceleyebilirsin.</a>
              {" "}Yazılım GPLv3 lisanslıdır. Kitaplar kendi hak koşullarına tabidir.
            </p>
            <h3>Yayına hazırlık</h3>
            <p>
              Özgün Türkçe metinleri akışkan EPUB olarak hazırlıyoruz.
            </p>
            <details>
              <summary>Kaynaklar ve lisanslar</summary>
              <p>Vikikaynak katkıda bulunanlarının metinleri <a className="ref" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> kapsamında yeniden biçimlendirildi. Açıklama notları çıkarıldı.</p>
              <ul>{books.filter(b=>b.sourceUrl).map(b=><li key={b.id}>
                <a className="ref" href={b.sourceUrl}>{b.title}</a> · {b.source.includes('CC BY-SA')?'Vikikaynak':'Sabahattin Ali Dijital Külliyatı'}
              </li>)}</ul>
            </details>
          </section>
        ) : (
          <>
            {person && <AuthorBio name={person}/>}
            <div className="toolbar">
              <h2>
                {person?'Eserleri':fav ? 'Okuma listem' : (q && !fav) || genre ? 'Sonuçlar' : 'Tüm kitaplar'}
                <small>{shown.length}</small>
              </h2>
              <div className="controls">
                {!person&&<label className="picker">
                  <SlidersHorizontal />
                  {genre || 'Tüm türler'}
                  <ChevronDown />
                  <select aria-label="Tür" value={genre} onChange={(e) => filter(e.target.value)}>
                    <option value="">Tüm türler</option>
                    {[...new Set(books.map((b) => b.genre))].map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </label>}
                <label className="picker">
                  <ArrowDownAZ />
                  {sort === 'title' ? 'Kitap adı' : sort === 'author' ? 'Yazar adı' : 'Sırala'}
                  <ChevronDown />
                  <select aria-label="Sırala" value={sort} onChange={(e) => order(e.target.value)}>
                    <option value="">Varsayılan</option>
                    <option value="title">Kitap adı</option>
                    <option value="author">Yazar adı</option>
                  </select>
                </label>
                <div className="switch">
                  <button className={!list ? 'on' : ''} aria-label="Izgara" onClick={() => view(false)}>
                    <LayoutGrid />
                  </button>
                  <button className={list ? 'on' : ''} aria-label="Liste" onClick={() => view(true)}>
                    <List />
                  </button>
                </div>
              </div>
            </div>
            <div className={list ? 'shelf rows' : 'shelf'}>
              {shown.map((b) => (
                <article key={b.id}>
                  <a className="open" href={bookLink(b)}>
                    <Cover book={b} />
                    <div className="booktext">
                      <h3>{b.title}</h3>
                      <span>{b.author}</span>
                      {list && (
                        <span>
                          {b.genre} · EPUB
                        </span>
                      )}
                    </div>
                  </a>
                  {saveButton(b)}
                </article>
              ))}
            </div>
            {loaded && !error && !books.length && (
              <div className="empty">
                <BookOpen />
                <h3>Henüz kitap yayımlanmadı.</h3>
              </div>
            )}
            {books.length > 0 && !shown.length && (
              <div className="empty">
                <BookOpen />
                <h3>{fav && !books.some((book) => saved.includes(book.id)) ? 'Okuma listen henüz boş.' : 'Eşleşen eser bulunamadı.'}</h3>
                <button
                  className="btn"
                  onClick={() => {
                    query('')
                    filter('')
                    location.hash = '#/'
                  }}
                >
                  Tüm kitaplara dön
                </button>
              </div>
            )}
          </>
        )}
      </main>
      <footer className="wrap">
        Açık Kitaplık <span>·</span> <a href="#/hakkinda">Hakkında</a>
        <span>·</span> <a href="./editor/">Yayın atölyesi</a>
        <span>·</span> <a href={repository}>GitHub</a>
      </footer>
    </>
  )
}

function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const change = () => {
      setHash(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  const [, route, id] = hash.split('/')
  if (route === 'oku' && id) return <Reader key={id} id={id} />
  return <Library route={route} id={id} />
}
createRoot(document.getElementById('root')!).render(<App />)
