import { cn } from '@/lib/cn'

/** Marca tipográfica: "folio" + punto en color de marca. */
export function Logo({ className, size = 'md' }: { className?: string; size?: 'md' | 'lg' }) {
  return (
    <span
      className={cn(
        'font-semibold tracking-[-0.04em] leading-none',
        size === 'lg' ? 'text-5xl sm:text-6xl' : 'text-xl',
        className,
      )}
    >
      folio<span className="text-brand">.</span>
    </span>
  )
}

export const TAGLINE = 'Cada euro tiene un propósito.'
