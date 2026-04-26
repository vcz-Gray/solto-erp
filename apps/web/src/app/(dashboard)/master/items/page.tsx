'use client'

import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { getItems, getItemDetail } from '@/actions/master-data'
import { useAction } from '@/lib/use-action'
import type { Tables } from '@solto/supabase'
import { Loader2, PackageSearch } from 'lucide-react'

type Item = Tables<'items'>
type ItemAlias = Tables<'item_aliases'>
type ColorVariant = Tables<'color_variants'>

interface ItemDetail {
  item: Item
  aliases: ItemAlias[]
  colors: ColorVariant[]
}

const MATERIAL_OPTIONS = ['all', 'PVC', 'PU', 'GP4'] as const
const STATUS_OPTIONS = ['all', 'ACTIVE', 'INACTIVE', 'DISCONTINUED'] as const
const STATUS_BADGE: Record<string, string> = {
  ACTIVE: 'badge-green',
  INACTIVE: 'badge-gray',
  DISCONTINUED: 'badge-red',
}

export default function MasterItemsPage() {
  const t = useTranslations('master_items')
  const [search, setSearch] = useState('')
  const [materialFilter, setMaterialFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)

  const {
    data: listData,
    loading: listLoading,
    error: listError,
    execute: fetchList,
  } = useAction(getItems, {
    initialInput: {},
    autoFetch: true,
  })

  useEffect(() => {
    fetchList({
      search: search || undefined,
      material_type: materialFilter !== 'all' ? materialFilter : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
    })
  }, [search, materialFilter, statusFilter])

  const { data: detail, loading: detailLoading, execute: fetchDetail } = useAction(getItemDetail)

  const handleSelectItem = (itemId: string) => {
    setSelectedItemId(itemId)
    fetchDetail({ item_id: itemId })
  }

  const items = listData?.items ?? []
  const total = listData?.total ?? 0

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t('subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <button className="erp-btn-primary">{t('new_item')}</button>
          <button className="erp-btn-secondary">{t('import_excel')}</button>
          <button className="erp-btn-secondary">{t('export_excel')}</button>
        </div>
      </div>

      <div className="flex gap-2 items-center">
        <input
          type="text"
          placeholder={t('search_placeholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="erp-input flex-1 max-w-sm"
        />
        <select
          value={materialFilter}
          onChange={(e) => setMaterialFilter(e.target.value)}
          className="erp-select"
        >
          {MATERIAL_OPTIONS.map((m) => (
            <option key={m} value={m}>
              {m === 'all' ? t('filter_material') : m}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="erp-select"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s === 'all' ? t('filter_status') : s}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground ml-auto">
          {listLoading ? t('count_loading') : t('count_total', { n: total })}
        </span>
      </div>

      {listError && (
        <div className="card-elevated p-4 border-red-200 bg-red-50 text-red-700 text-sm">
          {t('error_load', { msg: listError })}
          <button onClick={() => fetchList({})} className="ml-2 underline">
            {t('retry')}
          </button>
        </div>
      )}

      <div className="flex gap-5">
        <div className="flex-1 card-elevated overflow-hidden">
          {listLoading ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              <span className="text-sm">{t('loading_text')}</span>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <PackageSearch className="h-10 w-10 mb-3 opacity-40" />
              <p className="text-sm font-medium">{t('empty_title')}</p>
              <p className="text-xs mt-1">{t('empty_subtitle')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>{t('col_id')}</th>
                    <th>{t('col_common_name')}</th>
                    <th className="text-center">{t('col_material')}</th>
                    <th className="text-right">{t('col_thickness')}</th>
                    <th className="text-right">{t('col_width')}</th>
                    <th>{t('col_hs')}</th>
                    <th className="text-center">{t('col_origin')}</th>
                    <th className="text-center">{t('col_status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item.item_id}
                      className={`cursor-pointer ${selectedItemId === item.item_id ? 'row-selected' : ''}`}
                      onClick={() => handleSelectItem(item.item_id)}
                    >
                      <td className="cell-mono">{item.item_id}</td>
                      <td className="font-medium">{item.common_name}</td>
                      <td className="text-center">
                        <span className="badge-status badge-blue">{item.material_type}</span>
                      </td>
                      <td className="text-right cell-mono">{item.thickness_mm?.toFixed(2) ?? '-'}</td>
                      <td className="text-right cell-mono">{item.full_width_cm ?? '-'}</td>
                      <td className="cell-mono">{item.hs_code}</td>
                      <td className="text-center">{item.country_of_origin}</td>
                      <td className="text-center">
                        <span className={`badge-status ${STATUS_BADGE[item.status ?? ''] ?? 'badge-gray'}`}>
                          {item.status ?? '-'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selectedItemId && (
          <div className="w-96 space-y-4 shrink-0">
            {detailLoading ? (
              <div className="card-elevated p-8 flex items-center justify-center text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                <span className="text-sm">{t('loading_text')}</span>
              </div>
            ) : detail ? (
              <>
                <div className="card-elevated p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{t('detail_basic')}</h3>
                    <button
                      onClick={() => setSelectedItemId(null)}
                      className="erp-btn-secondary h-6 px-2 text-[11px]"
                    >
                      {t('detail_close')}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                    <div>
                      <span className="text-muted-foreground">{t('col_id')}:</span>{' '}
                      <span className="cell-mono">{detail.item.item_id}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t('col_material')}:</span>{' '}
                      <span className="badge-status badge-blue">{detail.item.material_type}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">{t('col_common_name')}:</span>{' '}
                      <span className="font-medium">{detail.item.common_name}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t('detail_thickness')}:</span>{' '}
                      {detail.item.thickness_mm ?? '-'}mm
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t('detail_width')}:</span>{' '}
                      {detail.item.full_width_cm ?? '-'}cm
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t('detail_backing')}:</span>{' '}
                      {detail.item.backing_type ?? '-'}
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t('col_origin')}:</span>{' '}
                      {detail.item.country_of_origin}
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">{t('detail_composition')}:</span>{' '}
                      {detail.item.composition ?? '-'}
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t('col_hs')}:</span>{' '}
                      <span className="cell-mono">{detail.item.hs_code}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t('col_status')}:</span>{' '}
                      <span className={`badge-status ${STATUS_BADGE[detail.item.status ?? ''] ?? 'badge-gray'}`}>
                        {detail.item.status ?? '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t('detail_m_per_roll')}:</span>{' '}
                      {detail.item.m_per_roll ?? '-'}M
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t('detail_kg_per_roll')}:</span>{' '}
                      {detail.item.kg_per_roll ?? '-'}kg
                    </div>
                  </div>
                </div>

                <div className="card-elevated p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{t('aliases_title', { n: detail.aliases.length })}</h3>
                    <button className="text-xs text-primary hover:underline">{t('add_alias')}</button>
                  </div>
                  {detail.aliases.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t('no_aliases')}</p>
                  ) : (
                    <div className="space-y-1.5">
                      {detail.aliases.map((alias) => (
                        <div
                          key={alias.alias_id}
                          className="flex items-center justify-between text-xs px-2.5 py-2 rounded-lg bg-muted/40"
                        >
                          <span className="cell-mono font-medium">
                            {alias.alias_name ?? alias.alias_code ?? '-'}
                          </span>
                          <div className="flex gap-1.5">
                            <span className="badge-status badge-blue">{alias.context_type}</span>
                            <span className="text-muted-foreground">{alias.context_id}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card-elevated p-4 space-y-2">
                  <h3 className="text-sm font-semibold">{t('colors_title', { n: detail.colors.length })}</h3>
                  {detail.colors.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t('no_colors')}</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {detail.colors.map((color) => (
                        <div
                          key={color.color_id}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border bg-card text-xs hover:shadow-sm transition-shadow"
                        >
                          <span className="font-medium">{color.color_name_en}</span>
                          {color.coach_p_code && (
                            <span className="text-muted-foreground cell-mono">{color.coach_p_code}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
