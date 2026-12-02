import { currencySymbol, splitMoney } from '@/lib/money'
import { cn } from '@/lib/cn'
import type { Cents } from '@/types/domain'

type Size = 'sm' | 'md' | 'lg' | 'xl' | 'display'

const sizes: Record<Size, { whole: string; dec: string }> = {
  sm: { whole: 'text-sm', dec: 'text-sm' },
  md: { whole: 'text-base', dec: 'text-base' },
  lg: { whole: 'text-2xl font-medium', dec: 'text-base' },
  xl: { whole: 'text-4xl font-medium', dec: 'text-xl' },
  display: { whole: 'text-6xl sm:text-7xl lg:text-8xl font-medium', dec: 'text-2xl sm:text-3xl' },
}

interface AmountProps {
  cents: Cents
  size?: Size
  className?: string
  /** Muestra "+" en positivos */
  signed?: boolean
  muted?: boolean
}

/** Cifra monetaria con tabular-nums y decimales subordinados. */
export function Amount({ cents, size = 'md', className, signed, muted }: AmountProps) {
  const { sign, whole, decimals } = splitMoney(cents)
  const s = sizes[size]
  const prefix = sign || (signed && cents > 0 ? '+' : '')
  const isSmall = size === 'sm' || size === 'md'
  return (
    <span
      className={cn(
        'num inline-flex items-baseline leading-none whitespace-nowrap',
        cents < 0 ? 'text-negative' : muted ? 'text-muted' : 'text-ink',
        className,
      )}
    >
      <span className={s.whole}>
        {prefix}
        {whole}
      </span>
      <span className={cn(s.dec, !isSmall && 'text-muted')}>,{decimals}</span>
      <span className={cn(s.dec, 'ml-[0.2em]', !isSmall && 'text-muted')}>{currencySymbol()}</span>
    </span>
  )
}
