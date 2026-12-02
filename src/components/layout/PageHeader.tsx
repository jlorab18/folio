import type { ReactNode } from 'react'
import { Eyebrow } from '@/components/ui'

/** Cabecera editorial de página: etiqueta, título grande y acciones alineadas a la base. */
export function PageHeader({ eyebrow, title, actions }: { eyebrow: string; title: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-10 flex flex-col gap-6 border-b border-ink pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <Eyebrow className="mb-2">{eyebrow}</Eyebrow>
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

/** Título de sección con línea divisoria. */
export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between border-b border-border pb-3">
      <h2 className="eyebrow text-ink!">{children}</h2>
      {aside}
    </div>
  )
}
