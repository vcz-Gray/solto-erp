'use client'

import { useTranslations } from 'next-intl'
import { formatNumber, formatDate } from '@solto/shared'

const MOCK_BACKING = [
  { id: 1, item: 'Grey (XS7803)', supplier: 'ABC Co.', stock: 500, producing: 200, est_after: 300, next_lot: 800, next_date: '2026-04-25' },
  { id: 2, item: 'Felt NW-001', supplier: 'DEF Ltd.', stock: 80, producing: 0, est_after: 80, next_lot: 500, next_date: '2026-04-30' },
  { id: 3, item: 'Canvas CV-002', supplier: 'GHI Corp.', stock: 150, producing: 100, est_after: 50, next_lot: 300, next_date: '2026-05-05' },
  { id: 4, item: 'Non-woven NW-003', supplier: 'JKL Inc.', stock: 320, producing: 50, est_after: 270, next_lot: 400, next_date: '2026-05-10' },
]

const LOW_THRESHOLD = 100

export default function BackingPage() {
  const t = useTranslations('backing')

  const lowStock = MOCK_BACKING.filter((b) => b.est_after < LOW_THRESHOLD)

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <p className="text-sm text-muted-foreground">{t('subtitle')}</p>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total')}</p>
          <p className="text-2xl font-bold">{MOCK_BACKING.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_low')}</p>
          <p className="text-2xl font-bold text-red-600">{lowStock.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_producing')}</p>
          <p className="text-2xl font-bold">{MOCK_BACKING.filter((b) => b.producing > 0).length}</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('update_stock')}</button>
        <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('request_order')}</button>
        <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('report_to_kr')}</button>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">{t('col_item')}</th>
              <th className="text-left">{t('col_supplier')}</th>
              <th className="text-right">{t('col_stock')}</th>
              <th className="text-right">{t('col_producing')}</th>
              <th className="text-right">{t('col_est_after')}</th>
              <th className="text-right">{t('col_next_lot')}</th>
              <th className="text-left">{t('col_next_date')}</th>
              <th className="text-center">{t('col_status')}</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_BACKING.map((b) => {
              const isLow = b.est_after < LOW_THRESHOLD
              return (
                <tr key={b.id} className={`border-t hover:bg-muted/30 ${isLow ? 'bg-red-50' : ''}`}>
                  <td className="font-medium">{b.item}</td>
                  <td>{b.supplier}</td>
                  <td className="text-right cell-mono">{formatNumber(b.stock)}</td>
                  <td className="text-right cell-mono">{b.producing > 0 ? formatNumber(b.producing) : '-'}</td>
                  <td className={`p-2 text-right font-mono ${isLow ? 'text-red-600 font-bold' : ''}`}>
                    {formatNumber(b.est_after)}
                    {isLow && ' ⚠️'}
                  </td>
                  <td className="text-right cell-mono">{formatNumber(b.next_lot)}</td>
                  <td className="text-xs">{formatDate(b.next_date)}</td>
                  <td className="text-center">
                    {isLow
                      ? <span className="badge-status badge-red">{t('status_low')}</span>
                      : <span className="badge-status badge-green">{t('status_normal')}</span>}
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
