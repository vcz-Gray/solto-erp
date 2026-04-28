import * as React from 'react'
import { Inbox, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

/**
 * 표준 빈 상태 — 페이지 또는 리스트 영역에 데이터 없을 때 표시.
 * ErpDataTable의 emptyState prop과 동일 형태.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  const Icon = icon ?? Inbox
  return (
    <div className={cn('flex flex-col items-center gap-3 py-12 text-muted-foreground', className)}>
      <Icon className="h-10 w-10 opacity-40" />
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && <p className="text-xs text-muted-foreground max-w-sm text-center">{description}</p>}
      {action}
    </div>
  )
}
