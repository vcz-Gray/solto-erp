'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import {
  MOCK_TOKEN_DICTIONARY,
  MOCK_UNMATCHED_QUEUE,
  TOKEN_CATEGORIES,
  type MockTokenDictItem,
} from '@/lib/mock-data'

const pendingCount = MOCK_UNMATCHED_QUEUE.filter((q) => q.status === 'PENDING').length

const CATEGORY_COLORS: Record<string, string> = {
  BRAND_PREFIX: 'badge-purple',
  PRODUCT_TYPE: 'badge-blue',
  QUALITY: 'badge-cyan',
  THICKNESS: 'badge-green',
  WIDTH: 'badge-green',
  SIDED: 'badge-yellow',
  BACKING: 'badge-orange',
  PATTERN: 'badge-pink',
  MODIFIER: 'badge-red',
  SEPARATOR: 'badge-gray',
}

export default function NormalizationDictionaryPage() {
  const t = useT('product_codes')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [editingToken, setEditingToken] = useState<MockTokenDictItem | null>(null)

  const filtered = useMemo(
    () =>
      MOCK_TOKEN_DICTIONARY.filter((tk) => {
        if (categoryFilter !== 'all' && tk.category !== categoryFilter) return false
        return true
      }).sort((a, b) => b.priority - a.priority),
    [categoryFilter],
  )

  const categoryStats = useMemo(() => {
    const stats = new Map<string, number>()
    for (const tk of MOCK_TOKEN_DICTIONARY) {
      stats.set(tk.category, (stats.get(tk.category) ?? 0) + 1)
    }
    return stats
  }, [])

  const columns = useMemo<ErpColumnDef<MockTokenDictItem>[]>(
    () => [
      {
        id: 'token',
        accessorKey: 'token',
        header: t('col_token', 'Token'),
        cell: ({ getValue }) => <span className="font-mono font-bold">{String(getValue())}</span>,
        meta: { label: t('col_token', 'Token') },
      },
      {
        id: 'category',
        accessorKey: 'category',
        header: t('col_category', 'Category'),
        cell: ({ getValue }) => (
          <span className={`badge-status ${CATEGORY_COLORS[String(getValue())] ?? 'bg-gray-100'}`}>
            {String(getValue())}
          </span>
        ),
        meta: { label: t('col_category', 'Category') },
      },
      {
        id: 'normalized_form',
        accessorKey: 'normalized_form',
        header: t('col_normalized', 'Normalized'),
        cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>,
        meta: { label: t('col_normalized', 'Normalized') },
      },
      {
        id: 'synonyms',
        accessorKey: 'synonyms',
        header: t('col_synonyms', 'Synonyms'),
        cell: ({ row }) => (
          <div className="flex gap-1 flex-wrap">
            {row.original.synonyms.map((syn) => (
              <span key={syn} className="badge-status bg-muted">{syn}</span>
            ))}
          </div>
        ),
        enableSorting: false,
        meta: { label: t('col_synonyms', 'Synonyms') },
      },
      {
        id: 'priority',
        accessorKey: 'priority',
        header: t('col_priority', 'Priority'),
        cell: ({ getValue }) => {
          const v = Number(getValue())
          return (
            <span
              className={`badge-status font-mono ${
                v >= 10 ? 'bg-red-50 text-red-600' :
                v >= 5 ? 'bg-yellow-50 text-yellow-600' :
                'bg-gray-50 text-gray-600'
              }`}
            >
              {v}
            </span>
          )
        },
        meta: { label: t('col_priority', 'Priority'), align: 'right' },
      },
      {
        id: 'is_active',
        accessorKey: 'is_active',
        header: t('col_status', 'Status'),
        cell: ({ getValue }) => (
          <span className={`badge-status ${getValue() ? 'badge-green' : 'bg-gray-100 text-gray-500'}`}>
            {getValue() ? t('status_active', 'Active') : t('status_inactive', 'Inactive')}
          </span>
        ),
        meta: { label: t('col_status', 'Status'), align: 'center' },
      },
      {
        id: 'action',
        header: t('col_action', 'Action'),
        cell: ({ row }) => (
          <button onClick={() => setEditingToken(row.original)} className="text-xs text-primary hover:underline">
            {t('btn_edit', 'Edit')}
          </button>
        ),
        meta: { label: t('col_action', 'Action'), align: 'center' },
        enableSorting: false,
      },
    ],
    [t],
  )

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title', 'Product Codes')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('subtitle', 'Per-SP fabric name mapping dictionary')}</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/product-codes/queue"
            className={`erp-btn h-8 px-3.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center select-none ${
              pendingCount > 0
                ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-sm'
                : 'border bg-card text-muted-foreground pointer-events-none opacity-50'
            }`}
          >
            {pendingCount > 0 ? t('match_needed', 'Needs match ({n})', { n: pendingCount }) : t('no_unmatched', 'No unmatched')}
          </Link>
          <button className="erp-btn-primary">{t('new_code', '+ Add code')}</button>
          <button className="erp-btn-secondary">{t('export_excel', 'Export Excel')}</button>
        </div>
      </div>

      {/* 카테고리 칩 */}
      <div className="flex gap-2 flex-wrap">
        {TOKEN_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(categoryFilter === cat ? 'all' : cat)}
            className={`px-3 py-1.5 rounded-full text-xs transition-colors ${
              categoryFilter === cat
                ? CATEGORY_COLORS[cat] ?? 'bg-gray-200'
                : 'bg-muted/50 text-muted-foreground hover:bg-muted'
            }`}
          >
            {cat} ({categoryStats.get(cat) ?? 0})
          </button>
        ))}
        {categoryFilter !== 'all' && (
          <button
            onClick={() => setCategoryFilter('all')}
            className="px-3 py-1.5 rounded-full text-xs bg-red-50 text-red-600 hover:bg-red-100"
          >
            {t('filter_clear', 'Clear filter')}
          </button>
        )}
      </div>

      <ErpDataTable
        data={filtered}
        columns={columns}
        getRowId={(t) => String(t.id)}
        searchPlaceholder={t('search_placeholder', 'Search token/normalized/synonym...')}
        labels={{
          rowCount: (n) => t('count_total', 'Total {n} (of {total})', { n, total: MOCK_TOKEN_DICTIONARY.length }),
        }}
        footerExtra={<p className="text-xs text-muted-foreground">{t('footer_note', '※ Priority: higher matches first. BRAND_PREFIX(15) > PRODUCT_TYPE(7-10) > QUALITY(5) > others(2-4)')}</p>}
      />

      {editingToken && (
        <div
          className="fixed inset-0 bg-black/30 flex items-center justify-center z-50"
          onClick={() => setEditingToken(null)}
        >
          <div
            className="bg-background rounded-lg border shadow-lg p-6 w-[480px] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold">{t('edit_title', 'Edit token: {token}', { token: editingToken.token })}</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs text-muted-foreground">{t('col_token', 'Token')}</label>
                <input className="h-8 w-full rounded border px-2 text-sm" defaultValue={editingToken.token} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">{t('col_category', 'Category')}</label>
                <select className="h-8 w-full rounded border px-2 text-sm" defaultValue={editingToken.category}>
                  {TOKEN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">{t('col_normalized', 'Normalized')}</label>
                <input className="h-8 w-full rounded border px-2 text-sm" defaultValue={editingToken.normalized_form} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">{t('col_priority', 'Priority')}</label>
                <input type="number" className="h-8 w-full rounded border px-2 text-sm" defaultValue={editingToken.priority} />
              </div>
              <div className="col-span-2">
                <label className="text-xs text-muted-foreground">{t('field_synonyms', 'Synonyms (comma separated)')}</label>
                <input className="h-8 w-full rounded border px-2 text-sm" defaultValue={editingToken.synonyms.join(', ')} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditingToken(null)} className="h-8 px-4 rounded border text-sm hover:bg-muted">
                {t('btn_cancel', 'Cancel')}
              </button>
              <button onClick={() => setEditingToken(null)} className="h-8 px-4 rounded bg-primary text-primary-foreground text-sm">
                {t('btn_save', 'Save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
