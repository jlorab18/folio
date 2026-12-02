import { cn } from '@/lib/cn'

interface MeterProps {
  /** 0–1. Por encima de 1 se marca como excedido. */
  value: number
  color?: string
  className?: string
  label?: string
}

/** Barra de progreso plana. */
export function Meter({ value, color = 'var(--folio-ink)', className, label }: MeterProps) {
  const over = value > 1
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      className={cn('relative h-1 w-full bg-border', className)}
    >
      <div
        className="absolute inset-y-0 left-0 transition-[width]"
        style={{ width: `${pct}%`, background: over ? 'var(--folio-negative)' : color }}
      />
    </div>
  )
}
