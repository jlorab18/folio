import { useState } from 'react'
import { Amount } from '@/components/ui'
import { cn } from '@/lib/cn'
import { KIND_META } from '@/lib/envelopeKinds'
import type { Cents, EnvelopeWithStats } from '@/types/domain'

interface Segment {
  id: string
  name: string
  amount: Cents
  color: string
  outline?: boolean
}

/**
 * Cómo está distribuido todo el dinero: una franja horizontal al 100%
 * con un segmento por sobre y otro para lo que queda sin asignar.
 * La identidad nunca depende solo del color: rótulo en el segmento si cabe
 * y leyenda tabular con nombre, porcentaje e importe.
 */
export function DistributionBar({ envelopes, unassigned }: { envelopes: EnvelopeWithStats[]; unassigned: Cents }) {
  const [hover, setHover] = useState<string | null>(null)

  const segments: Segment[] = envelopes
    .filter((e) => e.balance > 0)
    .map((e) => ({ id: e.id, name: e.name, amount: e.balance, color: KIND_META[e.kind].color }))
    .sort((a, b) => b.amount - a.amount)
  if (unassigned > 0) {
    segments.push({ id: 'unassigned', name: 'Sin asignar', amount: unassigned, color: 'var(--folio-surface)', outline: true })
  }
  const total = segments.reduce((s, x) => s + x.amount, 0)

  if (total === 0) {
    return (
      <div className="flex h-16 items-center border border-dashed border-border px-4 text-sm text-muted">
        Registra un ingreso y repártelo para ver cómo se distribuye tu dinero.
      </div>
    )
  }

  const pct = (n: Cents) => (n / total) * 100
  const fmtPct = (n: Cents) => `${Math.round(pct(n))} %`

  return (
    <div>
      <div className="flex h-16 gap-[2px] sm:h-20" role="img" aria-label="Distribución del dinero por sobre">
        {segments.map((s) => (
          <div
            key={s.id}
            onMouseEnter={() => setHover(s.id)}
            onMouseLeave={() => setHover(null)}
            title={`${s.name} · ${fmtPct(s.amount)}`}
            className={cn(
              'relative flex min-w-[3px] flex-col justify-end overflow-hidden px-2 pb-2 transition-opacity',
              s.outline ? 'text-ink' : 'text-on-category',
              s.outline && 'border border-ink',
              hover && hover !== s.id && 'opacity-40',
            )}
            style={{ width: `${pct(s.amount)}%`, background: s.color }}
          >
            {pct(s.amount) >= 9 && (
              <>
                <span className="num text-[13px] font-medium leading-tight">{fmtPct(s.amount)}</span>
                <span className="truncate text-[11px] leading-tight">{s.name}</span>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Leyenda tabular */}
      <ul className="mt-4 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {segments.map((s) => (
          <li
            key={s.id}
            onMouseEnter={() => setHover(s.id)}
            onMouseLeave={() => setHover(null)}
            className={cn(
              'grid grid-cols-[auto_1fr_auto_auto] items-baseline gap-3 border-b border-border py-2 text-sm transition-opacity',
              hover && hover !== s.id && 'opacity-40',
            )}
          >
            <span
              aria-hidden
              className={cn('inline-block size-2.5 translate-y-px', s.outline && 'border border-ink')}
              style={{ background: s.color }}
            />
            <span className="truncate">{s.name}</span>
            <span className="num text-muted">{fmtPct(s.amount)}</span>
            <Amount cents={s.amount} size="sm" />
          </li>
        ))}
      </ul>
    </div>
  )
}
