import { cn } from '@/lib/cn'

interface Option<T extends string> {
  value: T
  label: string
}

interface SegmentedProps<T extends string> {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
  label: string
}

/** Selector segmentado: celdas contiguas separadas por bordes de 1px. */
export function Segmented<T extends string>({ options, value, onChange, className, label }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex border border-ink', className)}>
      {options.map((o, i) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-10 flex-1 px-3 text-sm font-medium transition-colors',
              i > 0 && 'border-l border-ink',
              active ? 'bg-ink text-bg' : 'hover:bg-hover',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
