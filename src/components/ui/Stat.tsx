import type { ReactNode } from 'react'
import { Amount } from './Amount'
import { Eyebrow } from './Eyebrow'
import type { Cents } from '@/types/domain'

interface StatProps {
  label: string
  /** Importe en céntimos; o bien `value` para cualquier otra cifra */
  cents?: Cents
  value?: ReactNode
  note?: string
  /** Color de categoría (variable CSS) mostrado como marca junto a la etiqueta */
  marker?: string
}

/**
 * Celda de cifra con etiqueta. Pensada para colocarse en `<StatGrid>`,
 * que dibuja las líneas divisorias de la retícula.
 */
export function Stat({ label, cents, value, note, marker }: StatProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3 border-border py-6 max-lg:odd:pr-4 max-lg:even:border-l max-lg:even:pl-4 max-lg:nth-[n+3]:border-t lg:border-l lg:px-6 lg:nth-[n+5]:border-t lg:nth-[4n+1]:border-l-0 lg:nth-[4n+1]:pl-0">
      <Eyebrow className="flex items-center gap-2">
        {marker && <span aria-hidden className="inline-block size-2" style={{ background: marker }} />}
        {label}
      </Eyebrow>
      {cents !== undefined ? <Amount cents={cents} size="lg" /> : <span className="num text-2xl font-medium leading-none">{value}</span>}
      {note && <span className="text-[12px] text-muted">{note}</span>}
    </div>
  )
}

/** Retícula de 2 columnas (móvil) / 4 columnas (escritorio) separada por líneas. */
export function StatGrid({ children }: { children: ReactNode }) {
  return <section className="grid grid-cols-2 border-y border-border lg:grid-cols-4">{children}</section>
}
