'use client'

import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { MOCK_PRICE_LIST } from '@/lib/mock-data'
import { formatCurrency } from '@solto/shared'

const STATUS_OPTIONS = ['all', 'ACTIVE', 'EXPIRED'] as const
const SOURCE_OPTIONS = ['all', 'NEW', 'ML', 'CARRY_OVER', 'SURCHARGE'] as const

const SOURCE_BADGE: Record<string, string> = {
  NEW: 'badge-blue',
  ML: 'badge-cyan',
  CARRY_OVER: 'badge-purple',
  SURCHARGE: 'badge-orange',
}

const SOURCE_KEY: Record<string, string> = {
  NEW: 'source_new',
  ML: 'source_ml',
  CARRY_OVER: 'source_carry_over',
  SURCHARGE: 'source_surcharge',
}

export default function MasterPricesPage() {
  const t = useTranslations('master_prices')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')

  const filtered = useMemo(
    () =>
      MOCK_PRICE_LIST.filter((p) => {
        if (statusFilter !== 'all' && p.status !== statusFilter) return false
        if (sourceFilter !== 'all' && (p.price_source ?? 'NEW') !== sourceFilter) return false
        if (search) {
          const s = search.toLowerCase()
          return p.item_name.toLowerCase().includes(s) ||
            p.sp_name.toLowerCase().includes(s) ||
            p.item_id.toLowerCase().includes(s)
        }
        return true
      }),
    [search, statusFilter, sourceFilter],
  )

  const activePrices = MOCK_PRICE_LIST.filter((p) => p.status === 'ACTIVE')
  const avgMarginPct = activePrices.length > 0
    ? activePrices.reduce((sum, p) => sum + ((p.selling_price - p.buying_price) / p.selling_price * 100), 0) / activePrices.length
    : 0

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <div className="flex gap-2">
          <button className="erp-btn-primary">{t('register')}</button>
          <button className="erp-btn-secondary">{t('export_excel')}</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total')}</p>
          <p className="text-2xl font-bold">{MOCK_PRICE_LIST.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_active')}</p>
          <p className="text-2xl font-bold text-green-600">{activePrices.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_expired')}</p>
          <p className="text-2xl font-bold text-gray-400">{MOCK_PRICE_LIST.filter((p) => p.status === 'EXPIRED').length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_avg_margin')}</p>
          <p className="text-2xl font-bold text-green-600">{avgMarginPct.toFixed(1)}%</p>
        </div>
      </div>

      <div className="flex gap-2 items-center">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            placeholder={t('search_placeholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="erp-input w-full"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="erp-select">
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s === 'all' ? t('filter_status') : s === 'ACTIVE' ? t('status_active') : t('status_expired')}</option>
          ))}
        </select>
        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="erp-select">
          {SOURCE_OPTIONS.map((s) => (
            <option key={s} value={s}>{s === 'all' ? t('filter_source') : t(SOURCE_KEY[s]!)}</option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground ml-2">{t('count_total', { n: filtered.length })}</span>
      </div>

      <div className="card-elevated overflow-x-auto">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">{t('col_item')}</th>
              <th className="text-left">{t('col_sp')}</th>
              <th className="text-center">{t('col_brand')}</th>
              <th className="text-center">{t('col_source')}</th>
              <th className="text-center">{t('col_qty_range')}</th>
              <th className="text-right">{t('col_selling')}</th>
              <th className="text-right">{t('col_buying')}</th>
              <th className="text-right">{t('col_margin')}</th>
              <th className="text-right">{t('col_margin_pct')}</th>
              <th className="text-center">{t('col_effective')}</th>
              <th className="text-center">{t('col_status')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((price, i) => {
              const margin = price.selling_price - price.buying_price
              const marginPct = (margin / price.selling_price * 100)
              const sourceKey = price.price_source ?? 'NEW'
              return (
                <tr key={`${price.item_id}-${price.sp_id}-${i}`}>
                  <td>
                    <div>
                      <p className="font-medium">{price.item_name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{price.item_id}</p>
                    </div>
                  </td>
                  <td>{price.sp_name}</td>
                  <td className="text-center">
                    <span className="badge-status bg-muted">{price.brand}</span>
                  </td>
                  <td className="text-center">
                    <span className={`badge-status ${SOURCE_BADGE[sourceKey]}`}>
                      {t(SOURCE_KEY[sourceKey]!)}
                    </span>
                  </td>
                  <td className="text-center text-xs cell-mono text-muted-foreground">
                    {price.min_qty_m != null || price.max_qty_m != null
                      ? `${price.min_qty_m ?? 0}~${price.max_qty_m ?? '∞'}m`
                      : t('qty_all')}
                  </td>
                  <td className="text-right cell-mono">{formatCurrency(price.selling_price, 'USD')}</td>
                  <td className="text-right cell-mono">{formatCurrency(price.buying_price, 'USD')}</td>
                  <td className="p-2 text-right font-mono text-green-600">{formatCurrency(margin, 'USD')}</td>
                  <td className="text-right font-medium text-green-600">{marginPct.toFixed(1)}%</td>
                  <td className="text-center text-xs">
                    <span className="font-mono">{price.effective_from}</span>
                    <span className="text-muted-foreground"> ~ </span>
                    <span className="font-mono">{price.effective_to ?? t('current')}</span>
                  </td>
                  <td className="text-center">
                    <span className={`badge-status ${price.status === 'ACTIVE' ? 'badge-green' : 'bg-gray-100 text-gray-500'}`}>
                      {price.status === 'ACTIVE' ? t('status_active') : t('status_expired')}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-muted-foreground">{t('footer_note')}</div>
    </div>
  )
}
