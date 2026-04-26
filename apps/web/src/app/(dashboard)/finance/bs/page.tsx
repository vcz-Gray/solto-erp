'use client'

import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { MOCK_BS } from '@/lib/mock-data'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'

const BRAND_OPTIONS = ['all', 'MK', 'COACH', 'KS', 'DOMESTIC'] as const
const APPROVAL_OPTIONS = ['all', 'DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'] as const
const APPROVAL_COLORS: Record<string, string> = {
  DRAFT: 'badge-gray',
  SUBMITTED: 'badge-yellow',
  APPROVED: 'badge-green',
  REJECTED: 'badge-red',
}

export default function BSPage() {
  const t = useTranslations('bs')
  const tCommon = useTranslations('common_actions')

  const [brandFilter, setBrandFilter] = useState('all')
  const [approvalFilter, setApprovalFilter] = useState('all')
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

  const filtered = useMemo(
    () =>
      MOCK_BS.filter((bs) => {
        if (brandFilter !== 'all' && bs.brand !== brandFilter) return false
        if (approvalFilter !== 'all' && bs.approval_status !== approvalFilter) return false
        return true
      }),
    [brandFilter, approvalFilter],
  )

  const totalSelling = filtered.reduce((s, b) => s + b.selling_amount, 0)
  const totalBuying = filtered.reduce(
    (s, b) => s + (b.buying_currency === 'KRW' ? b.buying_amount / 1332 : b.buying_amount),
    0,
  )
  const marginPct = totalSelling > 0 ? ((totalSelling - totalBuying) / totalSelling) * 100 : 0

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
      </div>

      <div className="flex gap-2 items-center">
        <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} className="erp-select">
          {BRAND_OPTIONS.map((b) => (
            <option key={b} value={b}>{b === 'all' ? t('filter_brand') : b}</option>
          ))}
        </select>
        <select value={approvalFilter} onChange={(e) => setApprovalFilter(e.target.value)} className="erp-select">
          {APPROVAL_OPTIONS.map((a) => (
            <option key={a} value={a}>{a === 'all' ? t('filter_approval') : a}</option>
          ))}
        </select>
        <div className="flex-1" />
        <button
          disabled={selectedIds.size === 0}
          className="h-8 px-3 rounded bg-primary text-primary-foreground text-xs disabled:opacity-40"
        >
          {t('request_approval')}
        </button>
        <button className="erp-btn-secondary">Excel ↓</button>
        <button className="erp-btn-secondary">PDF ↓</button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total_selling')}</p>
          <p className="text-2xl font-bold">{formatCurrency(totalSelling, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total_buying')}</p>
          <p className="text-2xl font-bold">{formatCurrency(totalBuying, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_margin_amt')}</p>
          <p className="text-2xl font-bold text-green-600">
            {formatCurrency(totalSelling - totalBuying, 'USD')} ({marginPct.toFixed(1)}%)
          </p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_approval_status')}</p>
          <p className="text-sm mt-1">
            {t('approval_unapproved', { n: filtered.filter((b) => b.approval_status !== 'APPROVED').length })}
            {' / '}
            {t('approval_approved', { n: filtered.filter((b) => b.approval_status === 'APPROVED').length })}
          </p>
        </div>
      </div>

      <div className="card-elevated overflow-x-auto">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="w-8">
                <input
                  type="checkbox"
                  onChange={() => {
                    if (selectedIds.size === filtered.length) setSelectedIds(new Set())
                    else setSelectedIds(new Set(filtered.map((b) => b.bs_id)))
                  }}
                />
              </th>
              <th className="text-left">{t('col_date')}</th>
              <th className="text-left">{t('col_inv_no')}</th>
              <th className="text-center">{t('col_region')}</th>
              <th className="text-left">{t('col_brand')}</th>
              <th className="text-left">{t('col_item')}</th>
              <th className="text-right">{t('col_qty')}</th>
              <th className="text-left">{t('col_fac')}</th>
              <th className="text-right">{t('col_buying')}</th>
              <th className="text-right">{t('col_selling_usd')}</th>
              <th className="text-right">{t('col_margin_pct')}</th>
              <th className="text-center">{t('col_approval')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((bs) => (
              <tr key={bs.bs_id}>
                <td>
                  <input type="checkbox" checked={selectedIds.has(bs.bs_id)} onChange={() => toggleSelect(bs.bs_id)} />
                </td>
                <td className="text-xs">{formatDate(bs.etd)}</td>
                <td className="cell-mono">{bs.invoice_id}</td>
                <td className="text-center">
                  <span className={`badge-status ${bs.bs_region === 'KR' ? 'badge-blue' : 'badge-green'}`}>
                    {bs.bs_region}
                  </span>
                </td>
                <td>{bs.brand}</td>
                <td>{bs.item_name}</td>
                <td className="text-right cell-mono">{formatNumber(bs.qty_m)}</td>
                <td>{bs.factory_name}</td>
                <td className="text-right cell-mono">{formatCurrency(bs.buying_amount, bs.buying_currency)}</td>
                <td className="text-right cell-mono">{formatCurrency(bs.selling_amount, 'USD')}</td>
                <td className="text-right font-medium text-green-600">{bs.margin_pct}%</td>
                <td className="text-center">
                  <span className={`badge-status ${APPROVAL_COLORS[bs.approval_status] ?? 'bg-gray-100'}`}>
                    {bs.approval_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border bg-muted/30 p-4">
        <h3 className="text-sm font-semibold mb-2">{t('extra_costs')}</h3>
        <div className="flex gap-6 text-sm text-muted-foreground flex-wrap">
          <span>택배비: $120</span>
          <span>수출용 파렛: ₩38,000</span>
          <span>부가세(SEA): ₩1,554,300</span>
          <span>COURIER FEE: $45</span>
          <span>통관비: ₩120,000</span>
        </div>
      </div>

      <div className="text-xs text-muted-foreground">{t('auto_mapping_note')}</div>
    </div>
  )
}
