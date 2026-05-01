'use client'

import { MOCK_DASHBOARD, MOCK_NOTIFICATIONS } from '@/lib/mock-data'
import { formatCurrency, formatRelativeTime } from '@solto/shared'
import { useT } from '@/i18n/use-t';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertCircle,
  Clock,
  CheckCircle2,
  CircleDot,
} from 'lucide-react'
import { RiskShipmentKpi } from '@/components/dashboard/risk-shipment-kpi'

export default function DashboardPage() {
  const d = MOCK_DASHBOARD
  const t = useT('dashboard')

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('title', 'Dashboard')}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{t('subtitle', 'Track key metrics and recent activity at a glance')}</p>
      </div>

      {/* KPI 카드 4개 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title={t('kpi_margin', 'Margin')}
          value={`${d.kpi.margin_pct}%`}
          change={`+${d.kpi.margin_change}%p`}
          trend="up"
          accent="blue"
        />
        <KpiCard
          title={t('kpi_delivery', 'On-time delivery')}
          value={`${d.kpi.delivery_rate}%`}
          target={`${t('target', 'Target')} 95%`}
          trend="up"
          accent="emerald"
        />
        <KpiCard
          title={t('kpi_nc', 'NC rate')}
          value={`${d.kpi.nc_rate}%`}
          change="-0.5%p"
          target={`${t('target', 'Target')} 3%↓`}
          trend="down"
          accent="amber"
        />
        <KpiCard
          title={t('kpi_ml', 'ML consumption')}
          value={`${d.kpi.ml_consumption_rate}%`}
          target={`${t('target', 'Target')} 80%`}
          trend="neutral"
          accent="violet"
        />
      </div>

      <RiskShipmentKpi />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* 브랜드별 마진 */}
        <div className="card-elevated p-5">
          <h2 className="text-sm font-semibold mb-4">{t('margin_by_brand', 'Margin by brand')}</h2>
          <div className="space-y-4">
            {d.by_brand.map((b) => (
              <div key={b.brand} className="flex items-center gap-4">
                <span className="text-sm font-medium w-20 text-foreground">{b.brand}</span>
                <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                  <div
                    className="h-2 rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(b.margin_pct * 2.2, 100)}%`,
                      background: `linear-gradient(90deg, hsl(221 83% 53%) 0%, hsl(221 83% 63%) 100%)`,
                    }}
                  />
                </div>
                <div className="flex items-center gap-1.5 w-20 justify-end">
                  <span className="text-sm font-semibold tabular-nums">{b.margin_pct}%</span>
                  {b.trend === 'UP' ? <TrendingUp className="h-3.5 w-3.5 text-emerald-500" /> :
                   b.trend === 'DOWN' ? <TrendingDown className="h-3.5 w-3.5 text-red-500" /> :
                   <Minus className="h-3.5 w-3.5 text-muted-foreground" />}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 미수금 현황 */}
        <div className="card-elevated p-5">
          <h2 className="text-sm font-semibold mb-1">{t('receivables', 'Receivables')}</h2>
          <div className="text-2xl font-bold tracking-tight mb-4">
            {formatCurrency(d.receivables.total, 'USD')}
          </div>
          <div className="space-y-3">
            <ReceivableBar label={t('receivables_normal', 'Normal (≤30d)')} amount={d.receivables.normal} total={d.receivables.total} color="bg-emerald-500" />
            <ReceivableBar label={t('receivables_warning', 'Warning (31–60d)')} amount={d.receivables.warning} total={d.receivables.total} color="bg-amber-500" />
            <ReceivableBar label={t('receivables_critical', 'Critical (>60d)')} amount={d.receivables.critical} total={d.receivables.total} color="bg-red-500" />
          </div>
          {d.receivables.overdue_count > 0 && (
            <div className="flex items-center gap-1.5 mt-3 text-sm text-danger">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>{t('overdue_60d', '{count} overdue beyond 60 days', { count: d.receivables.overdue_count })}</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* 주의 사항 */}
        <div className="card-elevated p-5">
          <h2 className="text-sm font-semibold mb-4">{t('alerts', 'Alerts')}</h2>
          <div className="space-y-1">
            {d.alerts.map((alert, i) => (
              <a
                key={i}
                href={alert.link}
                className="flex items-start gap-2.5 px-2 py-2 rounded-lg hover:bg-muted/60 transition-colors"
              >
                <div className={`mt-0.5 h-2 w-2 rounded-full shrink-0 ${
                  alert.severity === 'CRITICAL' ? 'bg-red-500' : 'bg-amber-400'
                }`} />
                <span className="text-sm">{alert.message}</span>
              </a>
            ))}
          </div>
          <div className="border-t mt-3 pt-3">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>{t('pending_approvals', 'Pending: B&S {bs} | STPO {stpo}', { bs: d.pending_approvals.bs_count, stpo: d.pending_approvals.stpo_count })}</span>
            </div>
          </div>
        </div>

        {/* 최근 알림 */}
        <div className="card-elevated p-5">
          <h2 className="text-sm font-semibold mb-4">{t('recent_notifications', 'Recent notifications')}</h2>
          <div className="space-y-1">
            {MOCK_NOTIFICATIONS.map((n) => (
              <a
                key={n.id}
                href={n.link}
                className={`flex items-start gap-2.5 px-2 py-2 rounded-lg transition-colors ${
                  n.is_read ? 'opacity-50' : 'hover:bg-muted/60'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {n.category === 'receivable_overdue' ? <AlertCircle className="h-4 w-4 text-red-500" /> :
                   n.category === 'pi_overdue' ? <Clock className="h-4 w-4 text-amber-500" /> :
                   n.category === 'po_parsed' ? <CircleDot className="h-4 w-4 text-info" /> :
                   <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${n.is_read ? '' : 'font-medium'}`}>{n.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{n.body}</p>
                </div>
                <span className="text-[11px] text-muted-foreground whitespace-nowrap shrink-0">
                  {formatRelativeTime(n.created_at)}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function KpiCard({ title, value, change, target, trend, accent }: {
  title: string
  value: string
  change?: string
  target?: string
  trend: 'up' | 'down' | 'neutral'
  accent: 'blue' | 'emerald' | 'amber' | 'violet'
}) {
  const accentColors = {
    blue: 'from-blue-500/10 to-blue-500/5 border-blue-500/10',
    emerald: 'from-emerald-500/10 to-emerald-500/5 border-emerald-500/10',
    amber: 'from-amber-500/10 to-amber-500/5 border-amber-500/10',
    violet: 'from-violet-500/10 to-violet-500/5 border-violet-500/10',
  }

  const trendIcon = trend === 'up' ? <TrendingUp className="h-3.5 w-3.5 text-emerald-500" /> :
    trend === 'down' ? <TrendingDown className="h-3.5 w-3.5 text-emerald-500" /> :
    <Minus className="h-3.5 w-3.5 text-muted-foreground" />

  return (
    <div className={`rounded-xl border bg-gradient-to-br ${accentColors[accent]} p-4`}>
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <p className="text-2xl font-bold mt-1 tracking-tight">{value}</p>
      <div className="flex items-center gap-2 mt-1.5">
        {trendIcon}
        {change && (
          <span className="text-xs font-medium text-success">{change}</span>
        )}
        {target && (
          <span className="text-xs text-muted-foreground">{target}</span>
        )}
      </div>
    </div>
  )
}

function ReceivableBar({ label, amount, total, color }: {
  label: string
  amount: number
  total: number
  color: string
}) {
  const pct = total > 0 ? (amount / total) * 100 : 0
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs w-28 text-muted-foreground">{label}</span>
      <div className="flex-1 bg-muted rounded-full h-1.5 overflow-hidden">
        <div className={`${color} h-1.5 rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-medium w-24 text-right tabular-nums">{formatCurrency(amount, 'USD')}</span>
    </div>
  )
}
