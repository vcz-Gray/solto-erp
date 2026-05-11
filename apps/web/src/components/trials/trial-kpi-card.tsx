'use client'

/**
 * 트라이얼 KPI 카드 — D09e §5.1 + Coach 4-stage (COD-004) + L/DIP rounds (VNV-002)
 */

import { useT } from '@/i18n/use-t'

interface Props {
  byStatus: Record<string, number>
  byDivision: Record<string, number>
  byDevStage?: Record<string, number>
  byLabDipRound?: Record<number, number>
  byApprover?: Record<string, number>
  total: number
  season: string
  brand?: string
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

const COACH_STAGES = ['PROTO', 'LINE_OPENING', 'DP2', 'MW'] as const
const COACH_STAGE_LABELS: Record<string, string> = {
  PROTO: 'Proto',
  LINE_OPENING: 'LO',
  DP2: 'DP2',
  MW: 'MW',
}

export function TrialKpiCard({
  byStatus,
  byDivision,
  byDevStage,
  byLabDipRound,
  byApprover,
  total,
  season,
  brand,
}: Props) {
  const t = useT('trials')
  const isCoach = brand === 'COACH'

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

      {isCoach && byDevStage && (
        <div className="border-t pt-2 space-y-1.5">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase">
            {t('coach_pipeline', 'Coach 단계')}
          </p>
          <div className="flex items-center gap-1">
            {COACH_STAGES.map((s) => {
              const n = byDevStage[s] ?? 0
              return (
                <div key={s} className="flex-1 flex flex-col items-center">
                  <div
                    className={`w-full rounded text-center py-1 text-[10px] font-medium ${
                      n > 0 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {COACH_STAGE_LABELS[s]}
                  </div>
                  <span className="font-mono text-[11px] mt-0.5">{n}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {byLabDipRound && (byLabDipRound[1] || byLabDipRound[2] || byLabDipRound[3]) ? (
        <div className="border-t pt-2 space-y-1">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase">
            {t('lab_dip_rounds', 'L/DIP 차수')}
          </p>
          {[1, 2, 3, 4].map((r) =>
            byLabDipRound[r] ? (
              <div key={r} className="flex items-center justify-between text-xs">
                <span>
                  {r === 1 ? '1st' : r === 2 ? '2nd' : r === 3 ? '3rd' : `${r}th`} L/DIP
                </span>
                <span className="font-mono">{byLabDipRound[r]}</span>
              </div>
            ) : null,
          )}
        </div>
      ) : null}

      {byApprover && Object.keys(byApprover).length > 0 && (
        <div className="border-t pt-2 space-y-1">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase">
            {t('approvers', '승인자')}
          </p>
          {Object.entries(byApprover)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 4)
            .map(([k, v]) => (
              <div key={k} className="flex items-center justify-between text-xs">
                <span className={`truncate ${k.toLowerCase().includes('jay') ? 'font-semibold text-blue-700' : ''}`}>
                  {k}
                </span>
                <span className="font-mono">{v}</span>
              </div>
            ))}
        </div>
      )}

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
