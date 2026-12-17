import {connectBookLinks} from './shared'
import {ReportError, firstVisibleBlock} from './report-error'
import { useEffect, useState, useRef } from 'react'
import { ArrowLeft, Download, Moon, Sun } from 'lucide-react'


export function Reader({ id }: { id: string }) {
  const [size, change] = useState(20),
    [dark, toggle] = useState(false)
  const [headings, list] = useState<{ title: string; id: string }[]>([])
  const [html, set] = useState(''),
    [error, err] = useState('')
  const frame = useRef<HTMLIFrameElement>(null)
  const key = 'acik-reader-' + id
  const [file, setFile] = useState('')
  const [title, setTitle] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    async function load(){
      const options = {signal:controller.signal}
      const catalog = await fetch('./books/catalog.json', {...options, cache:'no-cache'})
      const item = (await catalog.json()).find((b:{id:string}) => b.id===id)
      if(!item || !/^[a-f0-9-]{36}$/.test(id) || !Number.isInteger(item.rev))throw new Error()
      setTitle(item.title)
      const base = './books/' + item.id + '-' + item.rev
      const response = await fetch(base+'.html',options)
      if(!response.ok)throw new Error()
      set(await response.text())
      setFile(base+'.epub')
    }
    load().catch(()=>{if(!controller.signal.aborted)err('Bu kitap bulunamadı veya katalogdan kaldırıldı.')})
    return ()=>controller.abort()
  }, [id])
  function appearance() {
    const doc = frame.current?.contentDocument
    if (!doc) return
    const body = doc.body.style
    body.maxWidth = '35em'
    body.margin = '0 auto'
    body.padding = '4vh 6vw 12vh'
    doc.documentElement.style.fontSize = size + 'px'
    doc.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    body.color = dark ? '#f4ecda' : '#182f2e'
    doc.documentElement.style.background = dark ? '#1f2927' : '#fdfcf8'
  }
  useEffect(appearance, [size, dark])
  function loaded() {
    connectBookLinks(frame.current!)
    const doc = frame.current!.contentDocument!
    appearance()
    list(
      Array.from(doc.querySelectorAll('h2[id]')).map((h) => ({ title: h.textContent || '', id: h.id })),
    )
    const root = doc.documentElement
    const last = localStorage.getItem(key)
    if (last) doc.getElementById(last)?.scrollIntoView()
    let timer: number
    doc.addEventListener('scroll', () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        const top = firstVisibleBlock(doc)
        if (top && root.clientHeight) localStorage.setItem(key, top.id)
      }, 120)
    })
  }
  return (
    <div className="reader" data-theme={dark ? 'dark' : 'light'}>
      <div className="readbar">
        <a href={'#/kitap/'+id} className="btn" title="Kitap sayfası">
          <ArrowLeft />
          Kitap sayfası
        </a>
        {headings.length>1 && <select
          aria-label="İçindekiler"
          value=""
          onChange={(e) =>
            frame.current?.contentDocument?.getElementById(e.target.value)?.scrollIntoView()
          }
        >
          <option value="">İçindekiler</option>
          {headings.map((h) => (
            <option value={h.id} key={h.id}>
              {h.title}
            </option>
          ))}
        </select>}
        <div className="actions">
          <button
            className="icon"
            title="Yazıyı küçült"
            disabled={size <= 14}
            onClick={() => change(size - 2)}
          >
            A−
          </button>
          <button
            className="icon"
            title="Yazıyı büyüt"
            disabled={size >= 32}
            onClick={() => change(size + 2)}
          >
            A+
          </button>
          <button className="icon" title="Tema değiştir" aria-pressed={dark} onClick={() => toggle(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          {file&&<a className="icon" title="EPUB indir" href={file} download><Download /></a>}
          {title && html && <ReportError title={title} frame={frame} />}
        </div>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        html && (
          <iframe
            ref={frame}
            sandbox="allow-same-origin"
            srcDoc={html}
            onLoad={loaded}
            title="Kitap metni"
          />
        )
      )}
    </div>
  )
}
