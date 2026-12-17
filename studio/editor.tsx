import {Editions} from './bibliography'
import {metadataIssue,type Bibliography} from '../src/bibliography'
import {standard} from './edition'
import {flushSync} from 'react-dom'
import { useEffect, useState, useRef, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudCheck,
  LockKeyhole,
  ScanText,
  TextCursorInput,
  Download,
  Eye,
  EyeOff,
  FileText,
  LoaderCircle,
  Merge,
  Plus,
  Redo2,
  Scissors,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { Brand, Modal, connectBookLinks } from '../src/shared'
import {createProject,genres,listProjects,openProject,removeProject,restoreVersion,saveProject,versions as historyList} from './api'
import {exportBook,proof} from './epub'

import {assess,included,verified,Review,type Rights,type NoteFields} from './review'

const kinds = {
  cover:'Kapak metni',
  body: 'Paragraf',
  chapter: 'Bölüm başlığı',
  sub: 'Alt başlık',
  note: 'Dipnot',
  preface: 'Önsöz',
  running: 'Üst / alt bilgi',
  verse: 'Şiir',
  quote: 'Alıntı',
  join: 'Önceki paragrafın devamı',
}
type Kind = keyof typeof kinds
export type Block = NoteFields & { kind: Kind; text: string; omit: boolean }
export type Page = { blocks: Block[]; ocr: boolean; confidence: number | null; reviewed: boolean }
type Layout = {
  font: string
  align: string
  indent: number
  leading: number
  spacing: number
  size: number
}
export type Book = Bibliography & {
  rights:Rights
  title: string
  author: string
  source: string
  genre: string
  pages: Page[]
  layout: Layout
}
export type Project = {
  original?: string[][]
  id: string
  title: string
  author: string
  pdf?:File
  total: number
  doc: Book
  rev: number
}

function Header() {
  return (
    <header className="site">
      <div className="wrap bar">
        <Brand href="../" />
        <a href="../" className="library-link"><ArrowLeft /> Kütüphaneye dön</a>
      </div>
    </header>
  )
}
function PdfPage({file,n,zoom}:{file:File;n:number;zoom:number}){
  const [image,set]=useState(''),[error,fail]=useState('')
  useEffect(()=>{
    let active=true
    import('./pdf').then(m=>m.pdfImage(file,n)).then(src=>{if(active)set(src)})
      .catch(e=>{if(active)fail(e.message)})
    return ()=>{active=false}
  },[file,n])
  return image?<img style={{width:100*zoom+'%'}} src={image} alt={'Kaynak sayfa '+n}/>:<p>{error||'Sayfa hazırlanıyor…'}</p>
}
function Import({ close, refresh }: { close: () => void; refresh: () => void }) {
  const [error, err] = useState(''),
    [busy, setBusy] = useState(false)
  const [progress,report]=useState('')
  const [isEpub, setEpub]=useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    const data = new FormData(e.currentTarget)
    try {
      const id = await createProject(data,report)
      refresh()
      close()
      location.hash = '#/editor/' + id
    } catch (e) {
      err((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <Modal close={close}>
      <h2>PDF veya EPUB aç</h2>
      <form className="form" onSubmit={submit}>
        <label>
          PDF veya EPUB · En fazla 100 MB
          <input required name="file" type="file" onChange={e=>setEpub(/\.epub$/i.test(e.target.files?.[0]?.name || ''))} accept=".pdf,.epub,application/pdf,application/epub+zip" />
        </label>
        <label>
          Kitap adı
          <input required name="title" maxLength={200} />
        </label>
        <label>
          Yazar
          <input required name="author" maxLength={160} />
        </label>
        {!isEpub && <label className="check">
          <input type="checkbox" name="force" />
          Her PDF sayfasında metin tanımayı (OCR) kullan
        </label>}
        <span className="muted">
          {isEpub
            ? 'EPUB’dan yalnızca metin alınır. Özgün kapak, görseller ve sayfa düzeni aktarılmaz.'
            : 'Taranmış sayfalarda metin tanıma otomatik çalışır. Bu seçeneği yalnızca PDF’den çıkan metin bozuksa kullanın.'}
        </span>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="btn primary">
          <Upload />
          {busy ? progress || 'İşleniyor…' : 'İçe aktar'}
        </button>
      </form>
    </Modal>
  )
}

export function Desk() {
  const [progress,report]=useState('')
  const [offline,setOffline]=useState('Çevrimdışı kullanım hazırlanıyor…')
  useEffect(()=>{
    const failed=()=>setOffline('Çevrimdışı kullanım hazır değil. Bağlantınızı ve tarayıcı depolama alanını kontrol edin.')
    if(!('serviceWorker' in navigator)){failed();return}
    const timeout=setTimeout(failed,60000)
    let alive=true
    navigator.serviceWorker.ready.then(()=>{
      clearTimeout(timeout)
      if(alive)setOffline('Çevrimdışı kullanıma hazır')
    }).catch(failed)
    return ()=>{alive=false;clearTimeout(timeout)}
  },[])
  const [projects, list] = useState<Awaited<ReturnType<typeof listProjects>>>(),
    [error, err] = useState(''),
    [upload, open] = useState(false),
    [busy, setBusy] = useState(false)
  const refresh = () =>
    listProjects()
      .then(list)
      .catch((e) => err(e.message))
  useEffect(() => {
    refresh()
  }, [])
  async function sample() {
    setBusy(true)
    try {
      const data = new FormData()
      data.set('file', await (await fetch('./sample.pdf')).blob(), 'sample.pdf')
      data.set('title', 'İskelede Bir Sabah')
      data.set('author', 'Açık Kitaplık')
      const id = await createProject(data,report)
      location.hash = '#/editor/' + id
    } catch (e) {
      err((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <>
      <Header />
      <main className="wrap desk">
        <section className="studio-start" aria-labelledby="studio-title">
          <div className="start-copy">
            <div className="studio-label">Yayın atölyesi</div>
            <h1 id="studio-title">Kendi e‑kitabınızı hazırlayın</h1>
            <p>PDF veya EPUB dosyanızı açın, metni düzenleyin ve sayfa düzenini önizleyin.
              Kitabınızı EPUB olarak indirin.</p>
            <div className="start-actions">
              <button className="btn primary" disabled={busy} onClick={() => open(true)}>
                <Upload /> PDF veya EPUB aç
              </button>
              <button className="btn" disabled={busy} onClick={sample}>
                {busy ? <><LoaderCircle /> {progress || 'Hazırlanıyor…'}</> : <>Örnek PDF ile dene <ArrowRight /></>}
              </button>
            </div>
            <div className="local-note"><LockKeyhole /> Dosyanız cihazınızda işlenir ve internette yayımlanmaz.</div>
          </div>
          <div className="studio-example" aria-hidden="true">
            <div className="sample-page">
              <strong>Önsöz</strong>
              Elinizdeki küçük anlatı, bir sabah vapurunu bekleyen iki yolcunun hikâyesidir.
              <div>Bu baskıya eklediğimiz açıklamaları sayfa altlarında bulabilirsiniz.</div>
              <small>1</small>
            </div>
            <div className="sample-book">
              <span>Öykü</span>
              <strong>İskelede<br/>Bir Sabah</strong>
              <div className="sample-scene" />
              <span>Açık Kitaplık</span>
            </div>
          </div>
        </section>
        {error && <p role="alert">{error}</p>}
        {projects?.length ? <section className="desk-projects">
          <h2>Projelerim <small>{projects.length}</small></h2>
          <p className="muted">Bu tarayıcıda kaydedilen çalışmalarınıza kaldığınız yerden devam edin.</p>
          {projects.map((p) => (
            <div key={p.id} className="project panel">
              <FileText />
              <div>
                <h3><a href={'#/editor/'+p.id}>{p.title}</a></h3>
                <span>
                  {p.author} · {p.total} sayfa
                </span>
              </div>
              <button className="btn" onClick={async()=>{
                if(confirm('“'+p.title+'” ve kayıt geçmişi bu tarayıcıdan silinsin mi?')){
                  try{await removeProject(p.id);refresh()}catch(e){err((e as Error).message)}
                }
              }}>Sil</button>
              <a className="btn primary" href={'#/editor/'+p.id}>Aç <ChevronRight/></a>
            </div>
          ))}
        </section> : null}
        <section className="studio-guide">
          <h2>Nasıl çalışır?</h2>
          <ol>
            <li>
              <ScanText />
              <h3>1. Metni içe alın</h3>
              <p>Taranmış PDF’lerde yazılar otomatik tanınır. EPUB’dan yalnızca metin alınır. Dosyanız yoksa üç sayfalık örnekle başlayabilirsiniz.</p>
            </li>
            <li>
              <TextCursorInput />
              <h3>2. Düzenleyin ve önizleyin</h3>
              <p>Metni aslıyla karşılaştırın, hataları düzeltin ve bölüm başlıklarını işaretleyin. Yazı tipini ve satır aralığını önizlemede deneyin.</p>
            </li>
            <li>
              <Download />
              <h3>3. Kitabınızı indirin</h3>
              <p>İstediğiniz zaman “Taslak EPUB indir” düğmesini kullanın. Kitabı yayına hazırlıyorsanız hak ve sayfa kontrollerini de tamamlayın.</p>
            </li>
          </ol>
        </section>
        <section className="studio-help">
          <h2>Sık sorulan sorular</h2>
          <details>
            <summary>Projelerim nerede saklanır?</summary>
            <p>Projeler yalnızca bu cihazdaki tarayıcı profilinize kaydedilir. Editörü aynı tarayıcıda açtığınızda “Projelerim” bölümünden devam edebilirsiniz. Site verilerini silmeden önce EPUB dosyanızı indirin.</p>
          </details>
          <details>
            <summary>Hangi dosyaları açabilirim?</summary>
            <p>En fazla 100 MB boyutunda PDF veya EPUB dosyası açabilirsiniz. PDF’ler için sınır 1.000 sayfadır. EPUB’un kapağı, görselleri ve özgün sayfa düzeni aktarılmaz.</p>
          </details>
          <details>
            <summary>Kitabım Açık Kitaplık’ta görünür mü?</summary>
            <p>Hayır. “Yayın” sekmesinde hazırladığınız paket de yalnızca cihazınıza indirilir. Paket, EPUB dosyasını, tarayıcıda okunabilen bir HTML sayfasını ve katalog kaydını içerir.</p>
          </details>
          <p role="status" className="offline-status"><CloudCheck /> {offline}</p>
        </section>
      </main>
      {upload && <Import close={() => open(false)} refresh={refresh} />}
    </>
  )
}

export function Editor({ id }: { id: string }) {
  const [p, set] = useState<Project>(),
    [error, err] = useState('')
  useEffect(() => {
    let alive=true
    openProject(id).then(data=>{if(alive)set(data)}).catch(e=>err(e.message))
    return ()=>{alive=false}
  }, [id])
  if (p?.doc) return <Work project={p} />
  return (
    <>
      <Header />
      <main className="wrap desk">
        <a className="btn" href="#/editor">
          <ArrowLeft />
          Yayın atölyesi
        </a>
        <h2>{p?.title}</h2>
        {error || 'Yükleniyor…'}
      </main>
    </>
  )
}

function Proof({ book, update }: { book: Book; update: (b: Book) => void }) {
  const [html, set] = useState(''),
    [error, err] = useState('')
  useEffect(() => {
    let active=true
    const timer=setTimeout(()=>{
      proof(book).then(html=>{if(active){set(html);err('')}})
        .catch(e=>{if(active)err(e.message)})
    },180)
    return ()=>{active=false;clearTimeout(timer)}
  }, [book])
  const s = book.layout
  const change = (patch: Partial<Layout>) => update({ ...book, layout: { ...s, ...patch } })
  return (
    <div className="proof">
      <section className="form">
        <h2>Açık Kitaplık dizgisi</h2>
        <p className="muted">Kapak, iç kapak ve bölüm düzeni tüm kitaplarda ortaktır. İçindekiler sayfası “Bölüm başlığı” olarak işaretlediğiniz metinlerden oluşur. Kapak bilgilerini Yayın sekmesinde düzenleyebilirsiniz.</p>
        <button className="btn" onClick={()=>change(standard)}>Standart dizgiye dön</button>
        <label>
          Yazı tipi
          <select value={s.font} onChange={(e) => change({ font: e.target.value })}>
            <option value="serif">Source Serif 4</option>
            <option value="sans-serif">Sans serif</option>
          </select>
        </label>
        <label>
          Hizalama
          <select value={s.align} onChange={(e) => change({ align: e.target.value })}>
            <option value="justify">İki yana yaslı</option>
            <option value="left">Sola yaslı</option>
          </select>
        </label>
        {(
          [
            ['size', 'Yazı boyutu', 75, 150, 5, '%'],
            ['leading', 'Satır yüksekliği', 1, 2.5, 0.1, ''],
            ['indent', 'İlk satır girintisi', 0, 3, 0.1, ' em'],
            ['spacing', 'Paragraf aralığı', 0, 2, 0.1, ' em'],
          ] as const
        ).map(([key, label, min, max, step, unit]) => (
          <label key={key}>
            {label} · {s[key]}
            {unit}
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={s[key]}
              onChange={(e) => change({ [key]: Number(e.target.value) })}
            />
          </label>
        ))}
        <p className="muted">
          EPUB metni ekrana göre yeniden akar. Okuyucu uygulaması yazı tipini ve sayfa boyutunu
          değiştirebilir.
        </p>
      </section>
      {error ? <p role="alert">{error}</p> : <iframe title="EPUB önizlemesi" sandbox="allow-same-origin" onLoad={e=>connectBookLinks(e.currentTarget)} srcDoc={html} />}
    </div>
  )
}

function Versions({
  path,
  restore,
  close,
}: {
  path: string
  restore: (b: Book) => void
  close: () => void
}) {
  const [versions, set] = useState<{ title: string; updated: string; rev: number }[]>(),
    [error, err] = useState('')
  const [choice, choose] = useState<number>(),
    [loading, load] = useState(false)
  useEffect(() => {
    historyList(path)
      .then(set)
      .catch((e) => err(e.message))
  }, [path])
  async function apply() {
    load(true)
    try {
      const doc = await restoreVersion(path,choice!)
      restore(doc)
      close()
    } catch (e) {
      err((e as Error).message)
      load(false)
    }
  }
  return (
    <Modal close={close}>
      <h2>Önceki kayıtlar</h2>
      <p className="muted">
        İlk aktarım ve son 20 kayıt saklanır. Geri yükleme yeni bir taslak
        oluşturur. Katalogdaki EPUB değişmez.
      </p>
      {error && <p role="alert">{error}</p>}
      {versions?.length ? (
        <div className="version-list">
          {versions.map((v) => (
            <label key={v.rev}>
              <input type="radio" name="rev" onChange={() => choose(v.rev)} />{' '}
              <span>
                {v.rev ? 'Sürüm ' + v.rev : 'İlk aktarım'} · {v.title}
                <small>{new Date(v.updated).toLocaleString('tr-TR')}</small>
              </span>
            </label>
          ))}
        </div>
      ) : (
        <p>{versions ? 'Henüz önceki kayıt yok.' : 'Yükleniyor…'}</p>
      )}
      <button className="btn primary" disabled={choice === undefined || loading} onClick={apply}>
        Taslağa geri yükle
      </button>
    </Modal>
  )
}

function Work({ project: p }: { project: Project }) {
  const path = p.id
  const place = 'acik-page-' + p.id
  const [versions, show] = useState(false)
  const [book, set] = useState(p.doc),
    [n, page] = useState(() => Number(localStorage.getItem(place)) || 0),
    [zoom, magnify] = useState(1)
  useEffect(() => localStorage.setItem(place, String(n)), [n, place])
  const [saved, record] = useState(p.doc),
    [error, err] = useState(''),
    [busy, wait] = useState(false)
  const [tab, go] = useState('Metin'),
    [find, search] = useState(''),
    [repl, replace] = useState('')
  const [from, start] = useState(1),
    [to, end] = useState(1)
  const undo = useRef<Book[]>([]),
    redo = useRef<Book[]>([]),
    rev = useRef(p.rev)
  const typing = useRef(''),
    last = useRef(0),
    dirty = book !== saved
  const current = book.pages[n],
    reviewed = book.pages.filter((pg) => pg.reviewed).length
  function update(next: Book, field = '') {
    if (!field || typing.current !== field || Date.now() - last.current > 1200)
      undo.current = [...undo.current.slice(-59), book]
    typing.current = field
    last.current = Date.now()
    redo.current = []
    const changed=next.title!==book.title||next.author!==book.author||next.source!==book.source||next.editions!==book.editions||
      next.pages.some((pg,i)=>pg.blocks!==book.pages[i].blocks)
    if(changed){
      // Text edits, splits, replacements and edition changes invalidate the old check.
      next={...next,pages:next.pages.map(pg=>{
        if(!pg.blocks.some(b=>b.note_verification && (b.kind!=='note'||!verified(b,next))))return pg
        return {...pg,reviewed:false,blocks:pg.blocks.map(b=>
          b.note_verification && (b.kind!=='note'||!verified(b,next)) ? {...b,note_verification:null} : b)}
      })}
      next={...next,rights:Object.fromEntries(Object.entries(next.rights??{}).map(([key,v])=>[key,{...v,status:'pending'}]))}
    }
    set(next)
  }
  function history(back: boolean) {
    const a = back ? undo : redo,
      b = back ? redo : undo
    if (a.current.length) {
      b.current.push(book)
      set(a.current.pop()!)
      typing.current = ''
    }
  }
  function edit(blocks: Block[], field = '', checked = false) {
    update(
      {
        ...book,
        pages: book.pages.map((pg, i) => (i === n ? { ...pg, blocks, reviewed: checked } : pg)),
      },
      field,
    )
  }
  function patch(i: number, b: Partial<Block>) {
    edit(
      current.blocks.map((v, j) => (j === i ? { ...v, ...b } : v)),
      b.text !== undefined ? n + '-' + i : b.note_evidence !== undefined ? 'evidence-'+n+'-'+i : '',
    )
  }
  function bulk(fn: (b: Block) => Block) {
    update({
      ...book,
      pages: book.pages.map((pg) => {
        const blocks = pg.blocks.map(fn)
        return blocks.some((b, i) => b !== pg.blocks[i]) ? { ...pg, blocks, reviewed: false } : pg
      }),
    })
  }
  function range(omit: boolean) {
    update({
      ...book,
      pages: book.pages.map((pg, i) =>
        i >= from - 1 && i < to
          ? { ...pg, reviewed: false, blocks: pg.blocks.map((b) => ({ ...b, omit })) }
          : pg,
      ),
    })
  }
  async function save(leaving = false) {
    if (!dirty) return
    rev.current=await saveProject(path,rev.current,book)
    // Remove the stale leave guard before the hash changes after a successful save.
    if (leaving) flushSync(() => record(book))
    else record(book)
  }
  async function action(fn: () => Promise<void>) {
    if (busy) return
    wait(true)
    err('')
    try {
      await fn()
    } catch (e) {
      err((e as Error).message)
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    if (!dirty) return
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = true
    }
    function leaving(e: Event) {
      if (!window.confirm('Kaydedilmemiş değişiklikler var. Kaydetmeden çıkılsın mı?'))
        e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    window.addEventListener('editor-leave', leaving)
    return () => {
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('editor-leave', leaving)
    }
  }, [dirty])
  useEffect(() => {
    if (!dirty || busy || error) return
    const id = setTimeout(() => action(save), 950)
    return () => clearTimeout(id)
  }, [book, dirty, busy, error])
  async function download() {
    await save()
    await exportBook(book,p.id,rev.current)
  }
  async function publish() {
    await save()
    await exportBook(book,p.id,rev.current,true)
  }
  const all = book.pages.flatMap((pg) => pg.blocks)
  const matches = find ? all.reduce((total, b) => total + b.text.split(find).length - 1, 0) : 0
  const jump = (i: number) => {
    page(i)
    go('Metin')
  }
  const checks=assess(book.rights??{},book.pages,book)
  const unresolved=checks.filter(item=>item.issue)
  const first = book.pages.findIndex((pg) => !pg.reviewed)
  return (
    <div className="work">
      {versions && <Versions path={path} close={() => show(false)} restore={(b) => update(b)} />}
      <header className="workhead">
        <button
          className="btn icon"
          title="Yayın atölyesine dön"
          disabled={busy}
          onClick={() =>
            action(async () => {
              await save(true)
              location.hash = '#/editor'
            })
          }
        >
          <ArrowLeft />
        </button>
        <div className="worktitle">
          <h3>{book.title}</h3>
          <span>{book.author}</span>
        </div>
        <div className="actions">
          <button
            className="icon"
            disabled={!undo.current.length}
            title="Geri al"
            onClick={() => history(true)}
          >
            <Undo2 />
          </button>
          <button
            className="icon"
            disabled={!redo.current.length}
            title="Yinele"
            onClick={() => history(false)}
          >
            <Redo2 />
          </button>
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              action(async () => {
                await save()
                show(true)
              })
            }
          >
            Geçmiş
          </button>
          <button className="btn" disabled={busy || !dirty} onClick={() => action(save)}>
            {busy ? (
              'İşleniyor…'
            ) : dirty ? (
              'Kaydet'
            ) : (
              <>
                <CloudCheck />
                Kaydedildi
              </>
            )}
          </button>
          <button className="btn primary" disabled={busy} onClick={() => action(download)}>
            <Download />
            Taslak EPUB indir
          </button>
        </div>
      </header>
      {error && <div role="alert">{error}</div>}
      <div className="tabs">
        {['Metin', 'Temizlik', 'Dizgi ve önizleme', 'Haklar', 'Yayın'].map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => go(t)}>
            {t}
          </button>
        ))}
        <span>
          {reviewed} / {book.pages.length} sayfa incelendi
        </span>
      </div>
      {tab === 'Metin' ? (
        <>
          <div className="pagebar">
            <div className="actions">
              <button className="icon" title="Önceki sayfa" disabled={!n} onClick={() => jump(n - 1)}>
                <ChevronLeft />
              </button>
              <select aria-label="Sayfa" value={n} onChange={(e) => jump(+e.target.value)}>
                {book.pages.map((pg, i) => (
                  <option key={i} value={i}>
                    Sayfa {i + 1} / {book.pages.length}
                    {pg.reviewed ? ' ✓' : ''}
                  </option>
                ))}
              </select>
              <button
                className="icon"
                title="Sonraki sayfa"
                disabled={n === book.pages.length - 1}
                onClick={() => jump(n + 1)}
              >
                <ChevronRight />
              </button>
              {current.ocr && <span className="tag">OCR · Güven %{current.confidence}</span>}
            </div>
            <div className="actions">
              <button
                className="btn"
                onClick={() => {
                  const omit = current.blocks.some((b) => !b.omit)
                  edit(current.blocks.map((b) => ({ ...b, omit })))
                }}
              >
                {current.blocks.some((b) => !b.omit) ? 'Sayfayı çıkar' : 'Sayfayı geri ekle'}
              </button>
              <button
                className={current.reviewed ? 'btn' : 'btn primary'}
                onClick={() => {
                  edit(current.blocks, '', !current.reviewed)
                  if (!current.reviewed && n < book.pages.length - 1) jump(n + 1)
                }}
              >
                <Check />
                {current.reviewed ? 'İncelendi' : 'İncelemeyi tamamla'}
              </button>
            </div>
          </div>
          <div className="compare" key={n}>
            <section>
              <div className="panehead">
                {p.original?'Kaynak EPUB metni':'Kaynak PDF'}
                <div className="actions">
                  <button
                    className="icon"
                    title="Uzaklaştır"
                    disabled={zoom <= 0.8}
                    onClick={() => magnify(zoom - 0.2)}
                  >
                    <ZoomOut />
                  </button>
                  <button
                    className="icon"
                    title="Yakınlaştır"
                    disabled={zoom >= 2}
                    onClick={() => magnify(zoom + 0.2)}
                  >
                    <ZoomIn />
                  </button>
                </div>
              </div>
              <div className="paper">
                {p.original?<div className="original" style={{fontSize:18*zoom}}>{p.original[n].map((line,i)=><p key={i}>{line}</p>)}</div>:<PdfPage file={p.pdf!} n={n+1} zoom={zoom}/>}
              </div>
            </section>
            <section>
              <div className="panehead">
                Düzenlenen metin <span>{current.blocks.filter((b) => included(b,book)).length} blok çıktıda</span>
              </div>
              <div className="blocks">
                {current.blocks.map((b, i) => (
                  <div key={i} className={'block ' + (b.omit ? 'omit ' : '') + b.kind}>
                    <div className="blockhead">
                      <select
                        aria-label="Metin türü"
                        value={b.kind}
                        onChange={(e) => patch(i, { kind: e.target.value as Kind })}
                      >
                        {Object.entries(kinds).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                      <div className="actions">
                        <button
                          className="icon"
                          title="İmleçten böl"
                          onClick={() => {
                            const input = document.getElementById('b' + i) as HTMLTextAreaElement
                            const pos = input.selectionStart
                            if (!pos || pos === b.text.length) {
                              input.focus()
                              err('Önce metnin içinde bölmek istediğiniz yere tıklayın.')
                              return
                            }
                            err('')
                            const a = [...current.blocks]
                            a.splice(
                              i,
                              1,
                              { ...b, text: b.text.slice(0, pos).trimEnd() },
                              { ...b, text: b.text.slice(pos).trimStart() },
                            )
                            edit(a)
                          }}
                        >
                          <Scissors />
                        </button>
                        <button
                          className="icon"
                          title="Önceki blokla birleştir"
                          disabled={!i || (b.kind==='note') !== (current.blocks[i-1].kind==='note')}
                          onClick={() => {
                            const a = [...current.blocks],
                              prev = a[i - 1]
                            a.splice(i - 1, 2, {
                              ...prev,
                              text:
                                (prev.text.endsWith('-') ? prev.text.slice(0, -1) : prev.text + ' ') +
                                b.text,
                            })
                            edit(a)
                          }}
                        >
                          <Merge />
                        </button>
                        <button
                          className="icon"
                          title={b.omit ? 'Geri ekle' : 'EPUB’dan çıkar'}
                          onClick={() => patch(i, { omit: !b.omit })}
                        >
                          {b.omit ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>
                    <textarea
                      id={'b' + i}
                      aria-label={'Metin ' + (i + 1)}
                      rows={Math.max(1, Math.ceil(b.text.length / 54))}
                      value={b.text}
                      onChange={(e) => patch(i, { text: e.target.value })}
                    />
                    {b.kind==='note' && <div className="note-review form">
                      <strong>{included(b,book) ? 'Doğrulanmış yazar dipnotu · Çıktıya dahil' :
                        b.omit ? 'Elle çıkarıldı' : 'Çıktıya dahil değil'}</strong>
                      <label>Dipnot kime ait?
                        <select value={b.note_origin??'unknown'} onChange={e=>patch(i,{
                          note_origin:e.target.value as Block['note_origin'],note_verification:null
                        })}>
                          <option value="unknown">Belirsiz</option>
                          <option value="author">Yazar</option>
                          <option value="editor">Yayınevi veya editör</option>
                          <option value="translator">Çevirmen</option>
                          <option value="library">Açık Kitaplık</option>
                        </select>
                      </label>
                      {b.note_origin==='author' && <>
                        <label>Doğrulama dayanağı
                          <input maxLength={2500} placeholder="Özgün baskı, sayfa veya kaynak bağlantısı"
                            value={b.note_evidence??''}
                            onChange={e=>patch(i,{note_evidence:e.target.value,note_verification:null})}/>
                        </label>
                        <label className="note-check">
                          <input type="checkbox" checked={verified(b,book)}
                            disabled={!b.note_evidence?.trim() || !b.text.trim()}
                            onChange={e=>patch(i,{note_verification:e.target.checked ?
                              {text:b.text,title:book.title,author:book.author,source:book.source,evidence:b.note_evidence??''} : null})}/>
                          Özgün kaynakla karşılaştırdım ve yazara ait olduğunu doğruladım.
                        </label>
                      </>}
                    </div>}
                  </div>
                ))}
                <button
                  className="btn"
                  onClick={() => edit([...current.blocks, { text: '', kind: 'body', omit: false }])}
                >
                  <Plus />
                  Paragraf ekle
                </button>
              </div>
            </section>
          </div>
        </>
      ) : tab === 'Dizgi ve önizleme' ? (
        <Proof book={book} update={update} />
      ) : tab === 'Temizlik' ? (
        <main className="tools">
          <section className="panel">
            <h2>Metin temizliği</h2>
            <p>
              Öneriler kitabın tamamını kapsar. Örnek metne tıklayarak kaynak sayfayı kontrol edin.
              Çıkarılan bloklar taslakta kalır.
            </p>
            {(['cover','running', 'note', 'preface'] as Kind[]).map((kind) => {
              const found = all.filter((b) => b.kind === kind),
                omit = found.some((b) => !b.omit)
              return (
                <div key={kind} className="group">
                  <div className="toolbar">
                    <b>
                      {kinds[kind]} · {found.length}
                    </b>
                    <button
                      className="btn"
                      disabled={!found.length}
                      onClick={() =>
                        bulk((b) => (b.kind === kind && b.omit !== omit ? { ...b, omit } : b))
                      }
                    >
                      {!found.length ? 'Bulunmadı' : omit ? 'Tümünü çıkar' : 'Geri ekle'}
                    </button>
                  </div>
                  {!!found.length && (
                    <details>
                      <summary>Önerileri incele</summary>
                      {book.pages.map(
                        (pg, i) =>
                          pg.blocks.some((b) => b.kind === kind) && (
                            <button key={i} onClick={() => jump(i)}>
                              s. {i + 1} ·{' '}
                              {pg.blocks
                                .filter((b) => b.kind === kind)
                                .map((b) => b.text)
                                .join(' — ')
                                .slice(0, 140)}
                            </button>
                          ),
                      )}
                    </details>
                  )}
                </div>
              )
            })}
            <p className="muted">
              Geri ekleme işlemi dipnotları doğrulamaz. Metin ekranında doğrulanmayan dipnotlar ve
              aynı sayfada onlarla eşleşen [1] veya ¹ biçimindeki işaretler
              EPUB’dan çıkar. Diğer işaretleri elle kontrol edin.
            </p>
          </section>
          <section className="panel form">
            <h2>Bul ve değiştir</h2>
            <label>
              Aranan metin
              <input value={find} onChange={(e) => search(e.target.value)} />
            </label>
            <label>
              Yeni metin
              <input value={repl} onChange={(e) => replace(e.target.value)} />
            </label>
            <button
              className="btn primary"
              disabled={!matches || repl === find}
              onClick={() => {
                bulk((b) => (b.text.includes(find) ? { ...b, text: b.text.split(find).join(repl) } : b))
                search('')
              }}
            >
              {matches} eşleşmeyi değiştir
            </button>
            <p className="muted">
              Büyük ve küçük harfler ayrı aranır. Metni değişen sayfalar yeniden incelemeye açılır.
            </p>
            {find &&
              book.pages.map(
                (pg, i) =>
                  pg.blocks.some((b) => b.text.includes(find)) && (
                    <button className="btn" key={i} onClick={() => jump(i)}>
                      Sayfa {i + 1}
                      <ArrowRight />
                    </button>
                  ),
              )}
          </section>
          <section className="panel form">
            <h2>Sayfa aralığı</h2>
            <p>
              Birden çok sayfaya yayılan önsöz, dizin veya yayıncı eklerini seçin. Bu aralıktaki tüm
              bloklar birlikte değişir.
            </p>
            <div className="range">
              <label>
                İlk sayfa
                <input
                  type="number"
                  min={1}
                  max={book.pages.length}
                  value={from || ''}
                  onChange={(e) => start(+e.target.value)}
                />
              </label>
              <label>
                Son sayfa
                <input
                  type="number"
                  min={from}
                  max={book.pages.length}
                  value={to || ''}
                  onChange={(e) => end(+e.target.value)}
                />
              </label>
            </div>
            <div className="actions">
              {[true, false].map((omit) => (
                <button
                  key={String(omit)}
                  className="btn"
                  onClick={() => range(omit)}
                  disabled={
                    !Number.isInteger(from) ||
                    !Number.isInteger(to) ||
                    from < 1 ||
                    to < from ||
                    to > book.pages.length
                  }
                >
                  {omit ? 'Aralığı çıkar' : 'Aralığı geri ekle'}
                </button>
              ))}
            </div>
          </section>
          <section className="panel form">
            <h2>OCR kontrolü</h2>
            <p>
              Boş görünen veya OCR güven puanı 85’in altında olan sayfalar burada listelenir. Yüksek
              puanlı sayfalarda da yazım hataları olabilir.
            </p>
            {book.pages.every((pg) => pg.blocks.length && (pg.confidence ?? 100) >= 85) && (
              <span>Bu ölçütlere uyan sayfa yok.</span>
            )}
            {book.pages.map(
              (pg, i) =>
                (!pg.blocks.length || (pg.confidence ?? 100) < 85) && (
                  <button className="btn" key={i} onClick={() => jump(i)}>
                    Sayfa {i + 1} · {pg.blocks.length ? 'Güven %' + pg.confidence : 'Metin yok'}{' '}
                    {pg.reviewed ? '✓' : ''}
                    <ArrowRight />
                  </button>
                ),
            )}
          </section>
        </main>
      ) : tab==='Haklar'? <Review items={checks} change={(key,d)=>update({...book,rights:{...book.rights,[key]:d}},'rights-'+key)} jump={jump}/> : (
        <main className="tools">
          <section className="panel form">
            <h2>Kitap bilgileri</h2>
            <p>Önce künye ve kaynak baskıyı girin. Metin, kitap adı, yazar veya kaynak değişince hak kararları yeniden incelemeye açılır.</p>
            {(['title', 'author', 'source'] as const).map((k, i) => (
              <label key={k}>
                {['Kitap adı', 'Yazar', 'Kaynak ve lisans bilgisi'][i]}
                <input
                  maxLength={[200, 160, 1500][i]}
                  value={book[k]}
                  onChange={(e) => update({ ...book, [k]: e.target.value }, k)}
                />
              </label>
            ))}
            <label>
              Tür
              <select value={book.genre} onChange={(e) => update({ ...book, genre: e.target.value })}>
                {genres.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
          </section>
          <section className="panel form">
            <h2>Yayın kontrolü</h2>
            <Editions book={book} change={patch=>update({...book,...patch},'bibliography')}/>
            {first !== -1 ? (
              <button className="btn" onClick={() => jump(first)}>
                Sayfa {first + 1} incelemesini aç
                <ArrowRight />
              </button>
            ) : (
              <p>Tüm sayfalar incelendi.</p>
            )}
            {!book.source.trim() && (
              <span className="muted">Kaynak baskıyı girin.</span>
            )}
            <button className="btn" onClick={()=>go('Haklar')}>Hak incelemesi · {checks.length-unresolved.length} / {checks.length}<ArrowRight/></button>
            {unresolved.length>0&&<div className="muted">Bekleyenler · {unresolved.map(x=>x.section.label).join(', ')}</div>}
            <span className="muted">Paket EPUB, okuma sayfası ve katalog kaydı içerir. İndirmek kitabı internette yayımlamaz.</span>
            <button
              className="btn primary"
              disabled={
                busy ||
                !!metadataIssue(book,true) ||
                first !== -1 ||
                unresolved.length>0 ||
                !book.source.trim() ||
                !book.title.trim() ||
                !book.author.trim()
              }
              onClick={() => action(publish)}
            >
              <BookOpen />
              Yayın paketini indir
            </button>
          </section>
        </main>
      )}
    </div>
  )
}
