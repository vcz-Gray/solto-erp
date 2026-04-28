'use client'

import * as React from 'react'
import { cn } from '../../lib/utils'

export type RowActionTone = 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'default'

const TONE_CLS: Record<RowActionTone, string> = {
  default: 'text-muted-foreground hover:bg-muted',
  primary: 'text-primary hover:bg-primary/10',
  info: 'text-info hover:bg-info-soft',
  success: 'text-success hover:bg-success-soft',
  warning: 'text-warning hover:bg-warning-soft',
  danger: 'text-danger hover:bg-danger-soft',
}

/**
 * 행 액션 버튼 — 데이터 테이블 행에 표시되는 작은 아이콘 버튼.
 * 색상은 tone prop으로 (raw text-red-600 등 사용 금지).
 */
export const RowActionButton = React.forwardRef<
  HTMLButtonElement,
  {
    icon: React.ComponentType<{ className?: string }>
    tone?: RowActionTone
    label: string  // tooltip
    onClick?: (e: React.MouseEvent) => void
    disabled?: boolean
    className?: string
  }
>(function RowActionButton({ icon: Icon, tone = 'default', label, onClick, disabled, className }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        'p-1 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed',
        TONE_CLS[tone],
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  )
})
