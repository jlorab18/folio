import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/** Etiqueta secundaria en mayúsculas. */
export function Eyebrow({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn('eyebrow block', className)} {...props} />
}
