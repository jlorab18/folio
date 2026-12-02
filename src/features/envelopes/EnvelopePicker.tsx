import { Amount, Swatch } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { Cents, EnvelopeWithStats } from '@/types/domain'

/** Valor especial para "Sin asignar" */
export const UNASSIGNED = '__unassigned__'

interface EnvelopePickerProps {
  envelopes: EnvelopeWithStats[]
  value: string | null
  onChange: (id: string) => void
  /** Muestra "Sin asignar" como primera opción con este saldo */
  unassigned?: Cents
  exclude?: string | null
  label: string
}

/**
 * Selección de sobre en un toque: retícula de celdas con color, nombre y saldo.
 * Sustituye al desplegable para reducir interacciones.
 */
export function EnvelopePicker({ envelopes, value, onChange, unassigned, exclude, label }: EnvelopePickerProps) {
  const items = envelopes.filter((e) => e.id !== exclude)
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 border-t border-l border-border">
      {unassigned !== undefined && (
        <Cell active={value === UNASSIGNED} onClick={() => onChange(UNASSIGNED)} name="Sin asignar" balance={unassigned} />
      )}
      {items.map((e) => (
        <Cell
          key={e.id}
          active={value === e.id}
          onClick={() => onChange(e.id)}
          name={e.name}
          balance={e.balance}
          swatch={<Swatch kind={e.kind} />}
        />
      ))}
    </div>
  )
}

function Cell({
  active,
  onClick,
  name,
  balance,
  swatch,
}: {
  active: boolean
  onClick: () => void
  name: string
  balance: Cents
  swatch?: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'flex min-h-16 flex-col items-start justify-between gap-2 border-r border-b border-border p-3 text-left transition-colors',
        active ? 'bg-ink text-bg' : 'bg-surface hover:bg-bg',
      )}
    >
      <span className="flex w-full items-center gap-2 text-sm font-medium">
        {swatch ?? <span aria-hidden className="inline-block size-3 shrink-0 border border-current" />}
        <span className="truncate">{name}</span>
      </span>
      <Amount cents={balance} size="sm" className={cn(active && 'text-bg!', 'opacity-80')} />
    </button>
  )
}
