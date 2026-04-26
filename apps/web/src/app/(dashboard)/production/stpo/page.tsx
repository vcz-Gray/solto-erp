'use client'

import { useTranslations } from 'next-intl'
import { formatDate, formatNumber } from '@solto/shared'

interface MockStpo {
  po_id: string
  factory: string
  item: string
  color: string
  total_qty: number
  stock_qty: number
  ml_shortage?: number
  status: string
  issued_date: string
}

const MOCK_STPO: MockStpo[] = [
  { po_id: 'STPO-26-001', factory: '유성', item: 'MK SIG SM', color: 'BROWN', total_qty: 500, stock_qty: 50, status: 'COMPLETED', issued_date: '2026-02-01' },
  { po_id: 'STPO-26-002', factory: 'FULIN', item: 'T-83809-92', color: 'SIGCTEXT BROWN', total_qty: 5, stock_qty: 0, status: 'COMPLETED', issued_date: '2026-01-10' },
  { po_id: 'STPO-26-003', factory: '유성', item: 'MK SIG SM', color: 'BLACK', total_qty: 1000, stock_qty: 0, status: 'IN_PRODUCTION', issued_date: '2026-03-15' },
  { po_id: 'STPO-26-010', factory: '유성', item: 'MK SIG SM', color: 'BLACK', total_qty: 3000, stock_qty: 200, status: 'ISSUED', issued_date: '2026-04-05' },
  { po_id: 'STPO-26-015', factory: 'FULIN', item: 'T-83809-92', color: 'NAVY - P18832', total_qty: 100, stock_qty: 92, ml_shortage: 8, status: 'DRAFT', issued_date: '2026-04-20' },
  { po_id: 'STPO-26-016', factory: 'FULIN', item: 'Nappa PU 0.78mm', color: 'CREAM', total_qty: 500, stock_qty: 420, ml_shortage: 80, status: 'DRAFT', issued_date: '2026-04-21' },
]

const ML_THRESHOLD_M = 10

const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'badge-gray',
  ISSUED: 'badge-blue',
  IN_PRODUCTION: 'badge-yellow',
  COMPLETED: 'badge-green',
}

export default function STPOPage() {
  const t = useTranslations('stpo')

  const mlShortageNegotiable = MOCK_STPO.filter((s) => s.ml_shortage && s.ml_shortage <= ML_THRESHOLD_M)
  const mlShortageNeedsProduction = MOCK_STPO.filter((s) => s.ml_shortage && s.ml_shortage > ML_THRESHOLD_M)

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">
          {t('new_stpo')}
        </button>
      </div>

      {(mlShortageNegotiable.length > 0 || mlShortageNeedsProduction.length > 0) && (
        <div className="card-elevated p-4 border-l-4 border-l-amber-500 bg-amber-50/50">
          <div className="flex items-start gap-3">
            <div className="text-amber-600 text-lg">⚠️</div>
            <div className="flex-1 space-y-2">
              <p className="text-sm font-semibold">{t('ml_alert_title')}</p>
              {mlShortageNegotiable.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  <span className="badge-status badge-yellow mr-2">{t('ml_negotiable_label')}</span>
                  {t('ml_negotiable_desc', { threshold: ML_THRESHOLD_M, n: mlShortageNegotiable.length })}
                </p>
              )}
              {mlShortageNeedsProduction.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  <span className="badge-status badge-red mr-2">{t('ml_needs_prod_label')}</span>
                  {t('ml_needs_prod_desc', { threshold: ML_THRESHOLD_M, n: mlShortageNeedsProduction.length })}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        {['DRAFT', 'ISSUED', 'IN_PRODUCTION', 'COMPLETED'].map((status) => (
          <div key={status} className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">{status}</p>
            <p className="text-2xl font-bold">{MOCK_STPO.filter((s) => s.status === status).length}</p>
          </div>
        ))}
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">{t('col_stpo')}</th>
              <th className="text-left">{t('col_factory')}</th>
              <th className="text-left">{t('col_item')}</th>
              <th className="text-left">{t('col_color')}</th>
              <th className="text-right">{t('col_total_qty')}</th>
              <th className="text-right">{t('col_ml_used')}</th>
              <th className="text-right">{t('col_ml_shortage')}</th>
              <th className="text-right">{t('col_new_prod')}</th>
              <th className="text-left">{t('col_issued')}</th>
              <th className="text-center">{t('col_status')}</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_STPO.map((s) => {
              const isNegotiable = s.ml_shortage && s.ml_shortage <= ML_THRESHOLD_M
              return (
                <tr key={s.po_id}>
                  <td className="p-2 font-mono text-xs font-medium">{s.po_id}</td>
                  <td>{s.factory}</td>
                  <td>{s.item}</td>
                  <td>{s.color}</td>
                  <td className="text-right cell-mono">{formatNumber(s.total_qty)}</td>
                  <td className="text-right cell-mono">
                    {s.stock_qty > 0 ? <span className="text-blue-600">{formatNumber(s.stock_qty)}</span> : '-'}
                  </td>
                  <td className="text-right cell-mono">
                    {s.ml_shortage ? (
                      <span
                        className={`badge-status ${isNegotiable ? 'badge-yellow' : 'badge-red'}`}
                        title={isNegotiable ? t('tooltip_negotiable') : t('tooltip_needs_prod')}
                      >
                        {s.ml_shortage}m
                      </span>
                    ) : '-'}
                  </td>
                  <td className="text-right cell-mono">{formatNumber(s.total_qty - s.stock_qty)}</td>
                  <td className="text-xs">{formatDate(s.issued_date)}</td>
                  <td className="text-center">
                    <span className={`badge-status ${STATUS_COLORS[s.status] ?? 'bg-gray-100'}`}>
                      {s.status}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
