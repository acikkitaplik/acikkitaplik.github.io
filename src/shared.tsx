import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function Modal({
  close,
  children,
  wide = false,
}: {
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      className={wide ? 'wide' : ''}
    >
      <div className="inside">
        <button className="close icon" aria-label="Kapat" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}

export function Brand({ href = '#/' }: { href?: string }) {
  return (
    <a className="brand" href={href}>
      <img src="./mark.svg" alt="" />
      Açık Kitaplık
    </a>
  )
}

// Fragment links in srcdoc otherwise resolve against the outer application URL.
export function connectBookLinks(frame: HTMLIFrameElement) {
  const doc = frame.contentDocument
  if (!doc) return
  for (const link of doc.querySelectorAll('a[href^="#"]')) {
    link.addEventListener('click', event => {
      event.preventDefault()
      const target = doc.getElementById(link.getAttribute('href')!.slice(1))
      if (!target) return
      target.tabIndex = -1
      target.focus({preventScroll:true})
      target.scrollIntoView()
    })
  }
}
