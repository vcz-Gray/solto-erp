'use client'

import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { MOCK_ITEM_DETAILS } from '@/lib/mock-data'

const ALL_COLORS = MOCK_ITEM_DETAILS.flatMap((item) =>
  item.colors.map((c) => ({
    ...c,
    item_id: item.item_id,
    item_name: item.common_name,
    material_type: item.material_type,
  })),
)

export default function MasterColorsPage() {
  const t = useTranslations('master_colors')

  const [search, setSearch] = useState('')
  const [itemFilter, setItemFilter] = useState('all')

  const itemOptions = ['all', ...MOCK_ITEM_DETAILS.map((i) => i.item_id)]

  const filtered = useMemo(
    () =>
      ALL_COLORS.filter((c) => {
        if (itemFilter !== 'all' && c.item_id !== itemFilter) return false
        if (search) {
          const s = search.toLowerCase()
          return c.color_name.toLowerCase().includes(s) ||
            c.color_code.toLowerCase().includes(s) ||
            c.item_name.toLowerCase().includes(s)
        }
        return true
      }),
    [search, itemFilter],
  )

  const colorGroups = useMemo(() => {
    const groups = new Map<string, typeof filtered>()
    for (const c of filtered) {
      const existing = groups.get(c.color_name) ?? []
      existing.push(c)
      groups.set(c.color_name, existing)
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [filtered])

  const validityKey = (status: string | null | undefined) => {
    switch (status) {
      case 'CONFIRMED': return 'valid_confirmed'
      case 'EXPIRING': return 'valid_expiring'
      case 'EXPIRED': return 'valid_expired'
      default: return 'valid_unconfirmed'
    }
  }
  const tooltipKey = (status: string | null | undefined) => {
    switch (status) {
      case 'CONFIRMED': return 'tooltip_confirmed'
      case 'EXPIRING': return 'tooltip_expiring'
      case 'EXPIRED': return 'tooltip_expired'
      default: return 'tooltip_unconfirmed'
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <div className="flex gap-2">
          <button className="erp-btn-primary">{t('new_color')}</button>
          <button className="erp-btn-secondary">{t('export_excel')}</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total_variants')}</p>
          <p className="text-2xl font-bold">{ALL_COLORS.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_unique')}</p>
          <p className="text-2xl font-bold">{new Set(ALL_COLORS.map((c) => c.color_name)).size}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_items')}</p>
          <p className="text-2xl font-bold">{new Set(ALL_COLORS.map((c) => c.item_id)).size}</p>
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
        <select value={itemFilter} onChange={(e) => setItemFilter(e.target.value)} className="erp-select">
          {itemOptions.map((i) => (
            <option key={i} value={i}>
              {i === 'all' ? t('filter_item') : MOCK_ITEM_DETAILS.find((d) => d.item_id === i)?.common_name ?? i}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground ml-2">{t('count_total', { n: filtered.length })}</span>
      </div>

      <div className="space-y-4">
        {colorGroups.map(([colorName, colors]) => (
          <div key={colorName} className="card-elevated p-4">
            <div className="flex items-center gap-3 mb-3">
              <div
                className="w-8 h-8 rounded-full border-2 border-white shadow"
                style={{ backgroundColor: colors[0]?.hex ?? '#ccc' }}
              />
              <h3 className="font-semibold">{colorName}</h3>
              <span className="text-xs text-muted-foreground">{t('items_count', { n: colors.length })}</span>
            </div>
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
              {colors.map((c, i) => (
                <div key={`${c.item_id}-${c.color_code}-${i}`} className="flex items-center gap-3 p-2 rounded bg-muted/30 text-xs">
                  <div className="w-6 h-6 rounded border shrink-0" style={{ backgroundColor: c.hex }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{c.item_name}</p>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <span className="font-mono">{c.color_code}</span>
                      {c.expires_at && (
                        <span className="text-[10px]" title={t('expires_at', { date: c.expires_at })}>
                          · ~{c.expires_at.slice(5)}
                        </span>
                      )}
                    </div>
                  </div>
                  {c.approval_status && (
                    <span
                      className={`badge-status text-[10px] ${
                        c.approval_status === 'CONFIRMED' ? 'badge-green' :
                        c.approval_status === 'EXPIRING' ? 'badge-yellow' :
                        c.approval_status === 'EXPIRED' ? 'badge-red' : 'badge-gray'
                      }`}
                      title={t(tooltipKey(c.approval_status))}
                    >
                      {t(validityKey(c.approval_status))}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
