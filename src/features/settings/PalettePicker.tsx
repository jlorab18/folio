import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'
import { PALETTES, type PaletteId } from './theme'

interface PalettePickerProps {
  value: PaletteId
  onChange: (palette: PaletteId) => void
}

/**
 * Selector visual de paleta. Cada opción es una miniatura de folio pintada con
 * su propia paleta (data-palette en la miniatura) en el modo activo.
 */
export function PalettePicker({ value, onChange }: PalettePickerProps) {
  return (
    <div role="radiogroup" aria-label="Paleta" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {PALETTES.map((p) => {
        const selected = p.id === value
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={p.name}
            onClick={() => onChange(p.id)}
            className={cn(
              'group relative flex flex-col border text-left transition-colors',
              selected ? 'border-ink outline outline-1 outline-ink' : 'border-border hover:border-muted',
            )}
          >
            <Thumbnail palette={p.id} />
            <span className="flex items-center justify-between border-t border-border px-3 py-2 text-[13px]">
              <span className={cn(selected && 'font-medium')}>{p.name}</span>
            </span>
            {selected && (
              <span aria-hidden className="absolute top-2 right-2 grid size-5 place-items-center bg-ink text-bg">
                <Check size={12} strokeWidth={2} />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** Miniatura de la interfaz: logo, cifra, barra de distribución y filas de sobres. */
function Thumbnail({ palette }: { palette: PaletteId }) {
  const cats = ['bg-fijos', 'bg-compras', 'bg-ocio', 'bg-alimentacion', 'bg-ahorro']
  const widths = [30, 24, 18, 16, 12]
  return (
    <span data-palette={palette} aria-hidden className="flex flex-col gap-2.5 bg-bg p-3">
      <span className="text-[11px] leading-none font-semibold tracking-[-0.04em] text-ink">
        folio<span className="text-brand">.</span>
      </span>
      <span className="num flex items-baseline text-lg leading-none font-medium text-ink">
        1.284<span className="text-[11px] text-muted">,50 €</span>
      </span>
      <span className="flex h-2.5 gap-px">
        {cats.map((c, i) => (
          <span key={c} className={c} style={{ width: `${widths.at(i)}%` }} />
        ))}
      </span>
      <span className="flex flex-col gap-1.5 border-t border-border pt-2">
        {cats.slice(0, 3).map((c) => (
          <span key={c} className="flex items-center gap-1.5">
            <span className={cn('size-1.5 shrink-0', c)} />
            <span className="h-1 flex-1 bg-border" />
            <span className="h-1 w-4 bg-ink" />
          </span>
        ))}
      </span>
      <span className="flex gap-1">
        <span className="h-3 flex-1 bg-ink" />
        <span className="h-3 w-6 bg-brand-strong" />
      </span>
    </span>
  )
}
