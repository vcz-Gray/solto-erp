'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { MOCK_SALES_ORDERS } from '@/lib/mock-data'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'

export default function PIPage() {
  const t = useTranslations('pi')

  const [selectedSP, setSelectedSP] = useState<string>('all')
  const piUnissued = MOCK_SALES_ORDERS.filter((o) => !o.pi_issued && o.status !== 'CANCELLED')
  const piIssued = MOCK_SALES_ORDERS.filter((o) => o.pi_issued)

  const spList = [...new Set(piUnissued.map((o) => o.sp_name))]
  const filtered = selectedSP === 'all' ? piUnissued : piUnissued.filter((o) => o.sp_name === selectedSP)

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const overdueCount = piUnissued.filter((o) => {
    const days = (Date.now() - new Date(o.order_date).getTime()) / 86400000
    return days > 3
  }).length

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_unissued')}</p>
          <p className="text-2xl font-bold text-orange-600">{t('days_unit', { n: piUnissued.length }).replace('일', '건').replace(' days', '')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_issued')}</p>
          <p className="text-2xl font-bold text-green-600">{piIssued.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_overdue')}</p>
          <p className="text-2xl font-bold text-red-600">{overdueCount}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm font-medium">{t('filter_sp')}:</span>
        <select
          value={selectedSP}
          onChange={(e) => { setSelectedSP(e.target.value); setSelectedIds(new Set()) }}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">{t('filter_all_sp', { n: piUnissued.length })}</option>
          {spList.map((sp) => (
            <option key={sp} value={sp}>{sp} ({piUnissued.filter((o) => o.sp_name === sp).length})</option>
          ))}
        </select>
        <div className="flex-1" />
        {selectedIds.size > 0 && (() => {
          const selected = filtered.filter((o) => selectedIds.has(o.order_id))
          const uniqueSPs = new Set(selected.map((o) => o.sp_name))
          const priceSources = new Set(selected.map((o) => o.price_source ?? 'NEW'))
          const canMerge = uniqueSPs.size === 1
          return (
            <div className="text-xs text-muted-foreground flex items-center gap-2">
              {canMerge ? (
                <>
                  <span className="badge-status badge-blue">{t('merge_one')}</span>
                  <span>{t('merge_desc', { n: selectedIds.size, sp: [...uniqueSPs][0] ?? '' })}</span>
                  {priceSources.size > 1 && (
                    <span className="badge-status badge-yellow">
                      {t('merge_split_price', { n: priceSources.size })}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-amber-600">{t('merge_warn_mixed')}</span>
              )}
            </div>
          )
        })()}
        <button
          disabled={selectedIds.size === 0}
          className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm disabled:opacity-50"
        >
          {t('create_selected', { n: selectedIds.size })}
        </button>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="w-8">
                <input
                  type="checkbox"
                  checked={selectedIds.size === filtered.length && filtered.length > 0}
                  onChange={() => {
                    if (selectedIds.size === filtered.length) setSelectedIds(new Set())
                    else setSelectedIds(new Set(filtered.map((o) => o.order_id)))
                  }}
                />
              </th>
              <th className="text-left">{t('col_sp')}</th>
              <th className="text-left">{t('col_po')}</th>
              <th className="text-left">{t('col_item')}</th>
              <th className="text-left">{t('col_color')}</th>
              <th className="text-right">{t('col_qty')}</th>
              <th className="text-right">{t('col_price')}</th>
              <th className="text-right">{t('col_amount')}</th>
              <th className="text-left">{t('col_due_date')}</th>
              <th className="text-center">{t('col_days')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => {
              const days = Math.floor((Date.now() - new Date(o.order_date).getTime()) / 86400000)
              const overdue = days > 3
              return (
                <tr key={o.order_id} className={`border-t hover:bg-muted/30 ${overdue ? 'bg-red-50' : ''}`}>
                  <td>
                    <input type="checkbox" checked={selectedIds.has(o.order_id)} onChange={() => toggleSelect(o.order_id)} />
                  </td>
                  <td className="font-medium">{o.sp_name}</td>
                  <td className="p-2 text-xs font-mono">{o.po_number}</td>
                  <td>{o.item_name}</td>
                  <td>{o.color}</td>
                  <td className="text-right cell-mono">{formatNumber(o.order_qty_m)}</td>
                  <td className="text-right cell-mono">{formatCurrency(o.selling_price, 'USD')}</td>
                  <td className="text-right cell-mono">{formatCurrency((o.selling_price ?? 0) * o.order_qty_m, 'USD')}</td>
                  <td className="text-xs">{formatDate(o.confirmed_xmill)}</td>
                  <td className="text-center">
                    {overdue
                      ? <span className="text-red-600 font-medium">{t('days_unit', { n: days })} 🔴</span>
                      : <span className="text-muted-foreground">{t('days_unit', { n: days })}</span>}
                  </td>
                </tr>
              )
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={10} className="p-8 text-center text-muted-foreground">{t('no_unissued')}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
