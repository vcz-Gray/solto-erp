import * as React from 'react'
import { CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react'
import { cn } from '../../lib/utils'

/**
 * AI 신뢰도 시각화 — D09 §2.4 기준 임계값
 *   ≥ 0.85 success (자동 매칭 OK)
 *   0.70~0.84 warning (검토 권장)
 *   < 0.70 danger (수동 처리)
 */
export function ConfidenceBadge({
  value,
  withIcon = true,
  showPercent = true,
  className,
}: {
  value: number
  withIcon?: boolean
  showPercent?: boolean
  className?: string
}) {
  const pct = Math.round(value * 100)
  const tone = value >= 0.85 ? 'success' : value >= 0.7 ? 'warning' : 'danger'
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'warning' ? AlertTriangle : AlertCircle
  const cls = tone === 'success' ? 'text-success' : tone === 'warning' ? 'text-warning' : 'text-danger'
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', cls, className)} title={`${pct}%`}>
      {withIcon && <Icon className="h-3.5 w-3.5" />}
      {showPercent && <span>{pct}%</span>}
    </span>
  )
}

/** 임계값별 border/bg 클래스 — Card 컨테이너용 */
export function confidenceCardClasses(value: number): string {
  if (value >= 0.85) return 'border-l-4 border-success bg-success-soft/30'
  if (value >= 0.7) return 'border-l-4 border-warning bg-warning-soft/30'
  return 'border-l-4 border-danger bg-danger-soft/30'
}
