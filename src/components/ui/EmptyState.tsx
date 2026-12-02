import type { ReactNode } from 'react'

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-start gap-4 border-y border-border py-12">
      <div>
        <p className="text-lg font-medium tracking-tight">{title}</p>
        {description && <p className="mt-1 max-w-md text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}
