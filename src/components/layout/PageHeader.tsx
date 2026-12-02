import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Eyebrow } from '@/components/ui'

/**
 * Cabecera editorial de página: volver atrás, etiqueta, título grande y
 * acciones alineadas a la base.
 */
export function PageHeader({ eyebrow, title, actions }: { eyebrow: string; title: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-10 border-b border-ink pb-6">
      <BackButton />
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Eyebrow className="mb-2">{eyebrow}</Eyebrow>
          <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">{title}</h1>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  )
}

/**
 * Vuelve a la pestaña anterior. Si no hay historial dentro de folio
 * (p. ej. se abrió el enlace directamente), lleva a Resumen.
 */
function BackButton() {
  const navigate = useNavigate()
  const location = useLocation()
  const hasHistory = location.key !== 'default'
  return (
    <button
      type="button"
      onClick={() => (hasHistory ? navigate(-1) : navigate('/'))}
      className="-ml-1 mb-6 inline-flex h-8 items-center gap-1.5 border border-transparent pr-2 pl-1 text-[13px] text-muted transition-colors hover:border-border hover:text-ink"
    >
      <ArrowLeft size={16} strokeWidth={1.5} />
      {hasHistory ? 'Atrás' : 'Resumen'}
    </button>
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
