'use client'

import { useTranslations } from 'next-intl'
import { MOCK_RECEIVABLES } from '@/lib/mock-data'
import { formatCurrency, formatDate } from '@solto/shared'

export default function ReceivablesPage() {
  const t = useTranslations('fin_receivables')

  const total = MOCK_RECEIVABLES.reduce((s, r) => s + r.amount, 0)
  const overdue = MOCK_RECEIVABLES.filter((r) => r.status === 'OVERDUE')
  const paid = MOCK_RECEIVABLES.filter((r) => r.status === 'PAID')

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total')}</p>
          <p className="text-2xl font-bold">{formatCurrency(total, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_normal')}</p>
          <p className="text-2xl font-bold text-green-600">{MOCK_RECEIVABLES.filter((r) => r.status === 'OPEN').length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_overdue_60')}</p>
          <p className="text-2xl font-bold text-red-600">{overdue.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_paid')}</p>
          <p className="text-2xl font-bold">{paid.length}</p>
        </div>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">{t('col_inv')}</th>
              <th className="text-left">{t('col_partner')}</th>
              <th className="text-right">{t('col_amount')}</th>
              <th className="text-left">{t('col_due')}</th>
              <th className="text-right">{t('col_paid')}</th>
              <th className="text-center">{t('col_status')}</th>
              <th className="text-right">{t('col_days')}</th>
              <th className="text-center">{t('col_action')}</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_RECEIVABLES.map((r) => (
              <tr key={r.receivable_id} className={`border-t hover:bg-muted/30 ${r.status === 'OVERDUE' ? 'bg-red-50' : ''}`}>
                <td className="cell-mono">{r.invoice_number}</td>
                <td className="font-medium">{r.sp_name}</td>
                <td className="text-right cell-mono">{formatCurrency(r.amount, r.currency)}</td>
                <td className="text-xs">{formatDate(r.due_date)}</td>
                <td className="text-right cell-mono">{formatCurrency(r.paid_amount, r.currency)}</td>
                <td className="text-center">
                  <span className={`badge-status ${
                    r.status === 'PAID' ? 'badge-green' :
                    r.status === 'OVERDUE' ? 'badge-red' :
                    'badge-blue'
                  }`}>
                    {r.status}
                  </span>
                </td>
                <td className="text-right">
                  {r.days_overdue > 0 && <span className="text-red-600 font-medium">{t('days_unit', { n: r.days_overdue })}</span>}
                </td>
                <td className="text-center">
                  {r.status !== 'PAID' && (
                    <button className="text-xs text-primary hover:underline">{t('register_payment')}</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
