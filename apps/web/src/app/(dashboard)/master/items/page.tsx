'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { getItems, getItemDetail } from '@/actions/master-data'
import { useAction } from '@/lib/use-action'
import type { Tables } from '@solto/supabase'
import { Loader2 } from 'lucide-react'

type Item = Tables<'items'>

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

  const { data: listData, loading: listLoading, error: listError, execute: fetchList } = useAction(getItems, {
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

  const handleSelectItem = (item: Item) => {
    setSelectedItemId(item.item_id)
    fetchDetail({ item_id: item.item_id })
  }

  const items = listData?.items ?? []
  const total = listData?.total ?? 0

  const columns = useMemo<ErpColumnDef<Item>[]>(
    () => [
      {
        id: 'item_id',
        accessorKey: 'item_id',
        header: t('col_id'),
        cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>,
        meta: { label: t('col_id') },
      },
      {
        id: 'common_name',
        accessorKey: 'common_name',
        header: t('col_common_name'),
        cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
        meta: { label: t('col_common_name') },
      },
      {
        id: 'material_type',
        accessorKey: 'material_type',
        header: t('col_material'),
        cell: ({ getValue }) => <span className="badge-status badge-blue">{String(getValue())}</span>,
        meta: { label: t('col_material'), align: 'center' },
      },
      {
        id: 'thickness_mm',
        accessorKey: 'thickness_mm',
        header: t('col_thickness'),
        cell: ({ getValue }) => <span className="cell-mono">{(getValue() as number | null)?.toFixed(2) ?? '-'}</span>,
        meta: { label: t('col_thickness'), align: 'right' },
      },
      {
        id: 'full_width_cm',
        accessorKey: 'full_width_cm',
        header: t('col_width'),
        cell: ({ getValue }) => <span className="cell-mono">{(getValue() as number | null) ?? '-'}</span>,
        meta: { label: t('col_width'), align: 'right' },
      },
      {
        id: 'hs_code',
        accessorKey: 'hs_code',
        header: t('col_hs'),
        cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>,
        meta: { label: t('col_hs') },
      },
      {
        id: 'country_of_origin',
        accessorKey: 'country_of_origin',
        header: t('col_origin'),
        meta: { label: t('col_origin'), align: 'center' },
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: t('col_status'),
        cell: ({ getValue }) => {
          const v = (getValue() as string | null) ?? '-'
          return <span className={`badge-status ${STATUS_BADGE[v] ?? 'badge-gray'}`}>{v}</span>
        },
        meta: { label: t('col_status'), align: 'center' },
      },
    ],
    [t],
  )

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

      {listError && (
        <div className="card-elevated p-4 border-red-200 bg-red-50 text-red-700 text-sm">
          {t('error_load', { msg: listError })}
          <button onClick={() => fetchList({})} className="ml-2 underline">{t('retry')}</button>
        </div>
      )}

      <div className="flex gap-5">
        <div className="flex-1 min-w-0">
          <ErpDataTable
            data={items}
            columns={columns}
            getRowId={(i) => i.item_id}
            onRowClick={handleSelectItem}
            getRowClassName={(i) => (selectedItemId === i.item_id ? 'bg-primary/5' : '')}
            searchPlaceholder={t('search_placeholder')}
            headerActions={
              <>
                <input
                  type="text"
                  placeholder={t('search_placeholder')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="erp-input flex-1 max-w-sm"
                />
                <select value={materialFilter} onChange={(e) => setMaterialFilter(e.target.value)} className="erp-select">
                  {MATERIAL_OPTIONS.map((m) => (
                    <option key={m} value={m}>{m === 'all' ? t('filter_material') : m}</option>
                  ))}
                </select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="erp-select">
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s === 'all' ? t('filter_status') : s}</option>
                  ))}
                </select>
              </>
            }
            enableGlobalSearch={false}
            labels={{
              empty: listLoading ? t('count_loading') : t('empty_title'),
              rowCount: (n) => t('count_total', { n }),
            }}
            footerExtra={
              <span className="text-xs text-muted-foreground">
                {listLoading ? t('count_loading') : t('count_total', { n: total })}
              </span>
            }
          />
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
                    <button onClick={() => setSelectedItemId(null)} className="erp-btn-secondary h-6 px-2 text-[11px]">
                      {t('detail_close')}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                    <div><span className="text-muted-foreground">{t('col_id')}:</span> <span className="cell-mono">{detail.item.item_id}</span></div>
                    <div><span className="text-muted-foreground">{t('col_material')}:</span> <span className="badge-status badge-blue">{detail.item.material_type}</span></div>
                    <div className="col-span-2"><span className="text-muted-foreground">{t('col_common_name')}:</span> <span className="font-medium">{detail.item.common_name}</span></div>
                    <div><span className="text-muted-foreground">{t('detail_thickness')}:</span> {detail.item.thickness_mm ?? '-'}mm</div>
                    <div><span className="text-muted-foreground">{t('detail_width')}:</span> {detail.item.full_width_cm ?? '-'}cm</div>
                    <div><span className="text-muted-foreground">{t('detail_backing')}:</span> {detail.item.backing_type ?? '-'}</div>
                    <div><span className="text-muted-foreground">{t('col_origin')}:</span> {detail.item.country_of_origin}</div>
                    <div className="col-span-2"><span className="text-muted-foreground">{t('detail_composition')}:</span> {detail.item.composition ?? '-'}</div>
                    <div><span className="text-muted-foreground">{t('col_hs')}:</span> <span className="cell-mono">{detail.item.hs_code}</span></div>
                    <div><span className="text-muted-foreground">{t('col_status')}:</span> <span className={`badge-status ${STATUS_BADGE[detail.item.status ?? ''] ?? 'badge-gray'}`}>{detail.item.status ?? '-'}</span></div>
                    <div><span className="text-muted-foreground">{t('detail_m_per_roll')}:</span> {detail.item.m_per_roll ?? '-'}M</div>
                    <div><span className="text-muted-foreground">{t('detail_kg_per_roll')}:</span> {detail.item.kg_per_roll ?? '-'}kg</div>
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
                        <div key={alias.alias_id} className="flex items-center justify-between text-xs px-2.5 py-2 rounded-lg bg-muted/40">
                          <span className="cell-mono font-medium">{alias.alias_name ?? alias.alias_code ?? '-'}</span>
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
                        <div key={color.color_id} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border bg-card text-xs">
                          <span className="font-medium">{color.color_name_en}</span>
                          {color.coach_p_code && <span className="text-muted-foreground cell-mono">{color.coach_p_code}</span>}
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
