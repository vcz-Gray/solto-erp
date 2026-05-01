'use client'

/**
 * 위험 발송 KPI — D09e §1.4 / IMPL04 §5
 * STD 미승인 상태에서 출하된 건수 (월간 누적) + 시즌별 개발 진행률
 */

import { useQuery } from '@tanstack/react-query'
import { useT } from '@/i18n/use-t'
import { getShippedWithoutStdKpi } from '@/actions/orders'
import { getTrialKpi } from '@/actions/dev-quality'
import { AlertTriangle, TrendingUp } from 'lucide-react'
import Link from 'next/link'

export function RiskShipmentKpi() {
  const t = useT('dashboard')

  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)

  const noStdQ = useQuery({
    queryKey: ['kpi-no-std', monthStart.toISOString().slice(0, 10)],
    queryFn: async () => {
      const r = await getShippedWithoutStdKpi({ from: monthStart.toISOString().slice(0, 10) })
      return r as unknown as { count: number; total_qty: number; items: unknown[] }
    },
  })

  const trialKpiQ = useQuery({
    queryKey: ['kpi-trials-current'],
    queryFn: async () => {
      const r = await getTrialKpi({ season: 'FA26' })
      return r as unknown as { byStatus: Record<string, number>; total: number }
    },
  })

  const noStd = noStdQ.data?.count ?? 0
  const noStdQty = noStdQ.data?.total_qty ?? 0
  const trialTotal = trialKpiQ.data?.total ?? 0
  const trialApproved = trialKpiQ.data?.byStatus?.APPROVED ?? 0
  const trialPct = trialTotal > 0 ? Math.round((trialApproved / trialTotal) * 100) : 0

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Link
        href="/weekly?filter=no_std"
        className={`rounded-lg border p-4 hover:shadow-sm transition-shadow ${
          noStd > 0 ? 'border-red-300 bg-red-50/40' : 'bg-card'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <AlertTriangle className="size-3" />
              {t('kpi_no_std', '미 인증 발송 (이번 달)')}
            </p>
            <p className={`text-3xl font-bold mt-1 ${noStd > 0 ? 'text-red-600' : 'text-foreground'}`}>
              {noStd}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {t('kpi_no_std_qty', '총 {qty}m', { qty: noStdQty.toLocaleString() })}
            </p>
          </div>
          {noStd > 0 && (
            <span className="badge-status bg-red-100 text-red-700 text-[10px]">
              {t('kpi_warning', '경고')}
            </span>
          )}
        </div>
        {noStd === 0 && (
          <p className="text-xs text-green-700 mt-2">
            {t('kpi_no_std_clean', '✓ 모든 출하가 STD 승인 컬러')}
          </p>
        )}
      </Link>

      <Link
        href="/development/trials?season=FA26"
        className="rounded-lg border bg-card p-4 hover:shadow-sm transition-shadow"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="size-3" />
              {t('kpi_dev_progress', '개발 진행률 (FA26)')}
            </p>
            <p className="text-3xl font-bold mt-1 text-foreground">{trialPct}%</p>
            <p className="text-xs text-muted-foreground mt-1">
              {t('kpi_dev_progress_detail', '{a} / {t} 승인', { a: trialApproved, t: trialTotal })}
            </p>
          </div>
        </div>
        <div className="mt-3 h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-green-500 transition-all"
            style={{ width: `${trialPct}%` }}
          />
        </div>
      </Link>
    </div>
  )
}
