import type { RefObject } from 'react'
import { Flag } from 'lucide-react'

const recipient = 'acikkitaplik@carduelis.dev'

export function firstVisibleBlock(doc: Document) {
  const height = doc.documentElement.clientHeight
  return Array.from(doc.querySelectorAll('body > [id]')).find(el => {
    const rect = el.getBoundingClientRect()
    return rect.bottom > 0 && rect.top < height
  })
}

type Props = {
  title: string
  frame?: RefObject<HTMLIFrameElement | null>
}

export function ReportError({title, frame}: Props) {
  function report() {
    const doc = frame?.current?.contentDocument
    const root = doc?.documentElement
    let subject = title.replace(/[\r\n]+/g, ' ')
    const body = ['Hata açıklaması:', '', '', window.location.href]
    if (doc && root?.clientHeight) {
      // The reader reflows text, so each screenful counts as one page.
      const page = 1 + Math.floor(Math.max(0, root.scrollTop) / root.clientHeight)
      subject += ' – Sayfa ' + page
      const block = firstVisibleBlock(doc)
      if (block) body.push('Metin konumu: ' + block.id)
    }
    window.location.href = 'mailto:' + recipient + '?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(body.join('\r\n'))
  }

  return (
    <button className="btn report-error" type="button" onClick={report}
      aria-label="Hata bildir" title="Hata bildir">
      <Flag aria-hidden="true" />
      <span>Hata bildir</span>
    </button>
  )
}
