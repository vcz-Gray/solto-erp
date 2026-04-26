'use client'

import { useTranslations } from 'next-intl'
import { formatDate, formatNumber } from '@solto/shared'

const MOCK_FILM_QTY = [
  { item: 'T-79788-88', connie: 3000, reservation: 2500, rmpo: 2000, ordered: 1800, blanket: 500, kr_stock: 200, vn_stock: 1000 },
  { item: 'T-84866-88', connie: 1500, reservation: 1200, rmpo: 1000, ordered: 800, blanket: 200, kr_stock: 100, vn_stock: 500 },
]

const MOCK_FILM_TRANSFERS = [
  { id: 1, date: '2026-04-10', item: 'T-79788-88', qty: 400, dest: 'VN', tracking: '10005218', status: 'SHIPPED', erica_inv: 'ST-26-0220' },
  { id: 2, date: '2026-04-12', item: 'T-84866-88', qty: 600, dest: 'KR', tracking: '10005219', status: 'RECEIVED', erica_inv: '' },
]

export default function FilmPage() {
  const t = useTranslations('film')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('register_order')}</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('register_transfer')}</button>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">{t('qty_status_title')}</h2>
        <div className="card-elevated overflow-x-auto">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">{t('col_item')}</th>
                <th className="text-right">{t('col_connie')}</th>
                <th className="text-right">{t('col_reservation')}</th>
                <th className="text-right">{t('col_rmpo')}</th>
                <th className="text-right">{t('col_ordered')}</th>
                <th className="text-right">{t('col_blanket')}</th>
                <th className="text-right">{t('col_kr_stock')}</th>
                <th className="text-right">{t('col_vn_stock')}</th>
                <th className="p-2 text-right text-red-600">{t('col_shortage')}</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_FILM_QTY.map((f) => {
                const shortage = f.rmpo - f.ordered - f.kr_stock - f.vn_stock
                return (
                  <tr key={f.item}>
                    <td className="p-2 font-mono text-xs font-medium">{f.item}</td>
                    <td className="text-right cell-mono">{formatNumber(f.connie)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.reservation)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.rmpo)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.ordered)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.blanket)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.kr_stock)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.vn_stock)}</td>
                    <td className="p-2 text-right font-mono text-red-600 font-medium">
                      {shortage > 0 ? formatNumber(shortage) : '-'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground mt-2">{t('qty_legend')}</p>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">{t('transfer_title')}</h2>
        <div className="card-elevated">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">{t('col_order_date')}</th>
                <th className="text-left">{t('col_item')}</th>
                <th className="text-right">{t('col_qty')}</th>
                <th className="text-center">{t('col_dest')}</th>
                <th className="text-left">{t('col_tracking')}</th>
                <th className="text-center">{t('col_status')}</th>
                <th className="text-left">{t('col_erica')}</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_FILM_TRANSFERS.map((row) => (
                <tr key={row.id}>
                  <td className="text-xs">{formatDate(row.date)}</td>
                  <td className="cell-mono">{row.item}</td>
                  <td className="text-right cell-mono">{formatNumber(row.qty)}</td>
                  <td className="text-center">
                    <span className={`badge-status ${row.dest === 'VN' ? 'badge-green' : 'badge-blue'}`}>{row.dest}</span>
                  </td>
                  <td className="p-2 text-xs font-mono">{row.tracking}</td>
                  <td className="text-center">
                    <span className={`badge-status ${row.status === 'RECEIVED' ? 'badge-green' : 'badge-yellow'}`}>{row.status}</span>
                  </td>
                  <td className="p-2 text-xs font-mono">{row.erica_inv || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground mt-2">{t('transfer_legend')}</p>
      </div>
    </div>
  )
}
