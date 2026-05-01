'use client'

/**
 * 트라이얼 KPI 카드 — D09e §5.1
 * 4단계 상태 + 4사업부 카운트
 */

import { useT } from '@/i18n/use-t'

interface Props {
  byStatus: Record<string, number>
  byDivision: Record<string, number>
  total: number
  season: string
}

const STATUS_COLORS: Record<string, string> = {
  DROP_HOLD: 'text-red-600',
  PENDING_TRIAL: 'text-purple-600',
  SENT_OUT: 'text-yellow-600',
  APPROVED: 'text-green-600',
}

const STATUS_DOTS: Record<string, string> = {
  DROP_HOLD: '🔴',
  PENDING_TRIAL: '🟣',
  SENT_OUT: '🟡',
  APPROVED: '🟢',
}

export function TrialKpiCard({ byStatus, byDivision, total, season }: Props) {
  const t = useT('trials')
  return (
    <div className="rounded-lg border bg-card p-4 space-y-3">
      <h3 className="text-sm font-semibold">
        {season} {t('dev_status', '개발 현황')}
      </h3>
      <div className="space-y-1.5">
        {(['DROP_HOLD', 'PENDING_TRIAL', 'SENT_OUT', 'APPROVED'] as const).map((s) => (
          <div key={s} className="flex items-center justify-between text-xs">
            <span className={`flex items-center gap-1.5 ${STATUS_COLORS[s]}`}>
              <span>{STATUS_DOTS[s]}</span>
              <span>{t(`status_${s.toLowerCase()}`, s.replace('_', ' '))}</span>
            </span>
            <span className="font-mono font-semibold">{byStatus[s] ?? 0}</span>
          </div>
        ))}
      </div>
      <div className="border-t pt-2 space-y-1.5">
        {(['OUTLET', 'MAINLINE', 'AW', 'CDLOD'] as const).map((d) => (
          <div key={d} className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t(`div_${d.toLowerCase()}`, `${d} DEV`)}</span>
            <span className="font-mono">{byDivision[d] ?? 0}</span>
          </div>
        ))}
      </div>
      <div className="border-t pt-2 flex items-center justify-between text-xs font-semibold">
        <span>TOTAL</span>
        <span className="font-mono">{total}</span>
      </div>
    </div>
  )
}
