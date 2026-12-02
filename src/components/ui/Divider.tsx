import { cn } from '@/lib/cn'

export function Divider({ className, strong }: { className?: string; strong?: boolean }) {
  return <hr className={cn('m-0 border-0 border-t', strong ? 'border-ink' : 'border-border', className)} />
}
