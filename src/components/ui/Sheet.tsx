import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Eyebrow } from './Eyebrow'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  eyebrow?: string
  children: ReactNode
  footer?: ReactNode
}

/**
 * Panel lateral (escritorio) / inferior (móvil).
 * Cierra con Escape o clic en el fondo. Bloquea el scroll del documento.
 */
export function Sheet({ open, onClose, title, eyebrow, children, footer }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  useLayoutEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const prevFocus = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const raf = requestAnimationFrame(() => {
      const target = panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')
      ;(target ?? panelRef.current)?.focus()
    })
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      prevFocus?.focus?.()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end">
      <div className="absolute inset-0 animate-fade-in bg-scrim" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative flex max-h-[92dvh] w-full animate-slide-up flex-col border-t border-ink bg-bg outline-none sm:max-h-none sm:max-w-md sm:border-t-0 sm:border-l"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-6 pt-6 pb-5">
          <div>
            {eyebrow && <Eyebrow className="mb-1.5">{eyebrow}</Eyebrow>}
            <h2 className="text-xl font-medium tracking-tight">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="-mr-2 grid size-9 place-items-center border border-transparent transition-colors hover:border-border"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
        {footer && <footer className="border-t border-border px-6 py-4">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
