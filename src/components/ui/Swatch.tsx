import { cn } from '@/lib/cn'
import { KIND_META } from '@/lib/envelopeKinds'
import type { EnvelopeKind } from '@/types/domain'

/** Cuadrado de color que identifica la categoría de un sobre. */
export function Swatch({ kind, className }: { kind: EnvelopeKind; className?: string }) {
  return <span aria-hidden className={cn('inline-block size-3 shrink-0', KIND_META[kind].bg, className)} />
}
