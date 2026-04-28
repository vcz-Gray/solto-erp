import * as React from 'react'
import { cn } from '../../lib/utils'

export type KpiTone = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'primary'

const TONE_CLS: Record<KpiTone, string> = {
  default: 'text-foreground',
  primary: 'text-primary',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  info: 'text-info',
}

/**
 * 표준 KPI 카드 — 라벨 + 큰 숫자/값 + (선택) 변화 보조 텍스트
 */
export function KpiCard({
  label,
  value,
  hint,
  tone = 'default',
  className,
}: {
  label: React.ReactNode
  value: React.ReactNode
  hint?: React.ReactNode
  tone?: KpiTone
  className?: string
}) {
  return (
    <div className={cn('card-elevated p-4', className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('text-2xl font-bold mt-1', TONE_CLS[tone])}>{value}</p>
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  )
}
