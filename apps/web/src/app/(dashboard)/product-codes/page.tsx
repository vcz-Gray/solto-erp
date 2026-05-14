'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useT } from '@/i18n/use-t'
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import {
  listTokens,
  upsertToken,
  deleteToken,
  type TokenCategory,
  type TokenRow,
} from '@/actions/product-codes'
import { listQueue } from '@/actions/product-codes'

const TOKEN_CATEGORIES: TokenCategory[] = [
  'BRAND_PREFIX',
  'PRODUCT_TYPE',
  'QUALITY',
  'THICKNESS',
  'WIDTH',
  'SIDED',
  'BACKING',
  'PATTERN',
  'MODIFIER',
  'SEPARATOR',
]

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

type DraftToken = {
  token_id?: number
  token: string
  category: TokenCategory
  canonical_form: string
  synonyms: string
  priority: number
  is_active: boolean
}

const emptyDraft = (): DraftToken => ({
  token: '',
  category: 'PRODUCT_TYPE',
  canonical_form: '',
  synonyms: '',
  priority: 0,
  is_active: true,
})

export default function NormalizationDictionaryPage() {
  const t = useT('product_codes')
  const qc = useQueryClient()
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [editing, setEditing] = useState<DraftToken | null>(null)

  const { data: tokensRes, isLoading } = useQuery({
    queryKey: ['tokens', categoryFilter],
    queryFn: () => listTokens({ category: categoryFilter }),
  })
  const tokens = tokensRes?.success ? tokensRes.data.tokens : []
  const total = tokensRes?.success ? tokensRes.data.total : 0

  const { data: queueRes } = useQuery({
    queryKey: ['queue-pending-count'],
    queryFn: () => listQueue({ status: 'PENDING', page: 1, pageSize: 1 }),
  })
  const pendingCount = queueRes?.success ? queueRes.data.total : 0

  const saveMut = useMutation({
    mutationFn: async (draft: DraftToken) => {
      const r = await upsertToken({
        token_id: draft.token_id,
        token: draft.token,
        category: draft.category,
        canonical_form: draft.canonical_form || null,
        synonyms: draft.synonyms
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        priority: draft.priority,
        is_active: draft.is_active,
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    onSuccess: () => {
      toast.success(t('saved', 'Saved'))
      qc.invalidateQueries({ queryKey: ['tokens'] })
      setEditing(null)
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const deleteMut = useMutation({
    mutationFn: async (token_id: number) => {
      const r = await deleteToken({ token_id })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      toast.success(t('deleted', 'Deleted'))
      qc.invalidateQueries({ queryKey: ['tokens'] })
      setEditing(null)
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const categoryStats = useMemo(() => {
    const stats = new Map<string, number>()
    for (const tk of tokens) stats.set(tk.category, (stats.get(tk.category) ?? 0) + 1)
    return stats
  }, [tokens])

  const columns = useMemo<ErpColumnDef<TokenRow>[]>(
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
        id: 'canonical_form',
        accessorKey: 'canonical_form',
        header: t('col_normalized', 'Canonical'),
        cell: ({ getValue }) => <span className="cell-mono">{String(getValue() ?? '')}</span>,
        meta: { label: t('col_normalized', 'Canonical') },
      },
      {
        id: 'synonyms',
        accessorKey: 'synonyms',
        header: t('col_synonyms', 'Synonyms'),
        cell: ({ row }) => (
          <div className="flex gap-1 flex-wrap">
            {(row.original.synonyms ?? []).map((syn) => (
              <span key={syn} className="badge-status bg-muted">
                {syn}
              </span>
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
                v >= 10
                  ? 'bg-red-50 text-danger'
                  : v >= 5
                    ? 'bg-yellow-50 text-warning'
                    : 'bg-gray-50 text-gray-600'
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
          <button
            onClick={() =>
              setEditing({
                token_id: row.original.token_id,
                token: row.original.token,
                category: row.original.category,
                canonical_form: row.original.canonical_form ?? '',
                synonyms: (row.original.synonyms ?? []).join(', '),
                priority: row.original.priority,
                is_active: row.original.is_active,
              })
            }
            className="text-xs text-primary hover:underline"
          >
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
          <p className="text-sm text-muted-foreground mt-1">
            {t('subtitle', 'Token dictionary for PO description normalization (D06 §3.2)')}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/product-codes/queue"
            className={`erp-btn h-8 px-3.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center select-none ${
              pendingCount > 0
                ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-sm'
                : 'border bg-card text-muted-foreground'
            }`}
          >
            {pendingCount > 0
              ? t('match_needed', 'Needs match ({n})', { n: pendingCount })
              : t('no_unmatched', 'No unmatched')}
          </Link>
          <button className="erp-btn-primary" onClick={() => setEditing(emptyDraft())}>
            {t('new_code', '+ Add token')}
          </button>
        </div>
      </div>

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
            className="px-3 py-1.5 rounded-full text-xs bg-red-50 text-danger hover:bg-red-100"
          >
            {t('filter_clear', 'Clear filter')}
          </button>
        )}
      </div>

      <ErpDataTable
        data={tokens}
        columns={columns}
        getRowId={(t) => String(t.token_id)}
        isLoading={isLoading}
        searchPlaceholder={t('search_placeholder', 'Search token/canonical/synonym...')}
        labels={{
          rowCount: (n) => t('count_total', 'Total {n} (of {total})', { n, total }),
        }}
        footerExtra={
          <p className="text-xs text-muted-foreground">
            {t(
              'footer_note',
              '※ Priority: higher matches first. BRAND_PREFIX(15) > PRODUCT_TYPE(7-10) > QUALITY(5) > others(2-4)',
            )}
          </p>
        }
      />

      {editing && (
        <div
          className="fixed inset-0 bg-black/30 flex items-center justify-center z-50"
          onClick={() => setEditing(null)}
        >
          <div
            className="bg-background rounded-lg border shadow-lg p-6 w-[480px] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold">
              {editing.token_id
                ? t('edit_title', 'Edit token: {token}', { token: editing.token })
                : t('new_title', 'New token')}
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs text-muted-foreground">{t('col_token', 'Token')}</label>
                <input
                  className="h-8 w-full rounded border px-2 text-sm"
                  value={editing.token}
                  onChange={(e) => setEditing({ ...editing, token: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">{t('col_category', 'Category')}</label>
                <select
                  className="h-8 w-full rounded border px-2 text-sm"
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as TokenCategory })
                  }
                >
                  {TOKEN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">{t('col_normalized', 'Canonical')}</label>
                <input
                  className="h-8 w-full rounded border px-2 text-sm"
                  value={editing.canonical_form}
                  onChange={(e) => setEditing({ ...editing, canonical_form: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">{t('col_priority', 'Priority')}</label>
                <input
                  type="number"
                  className="h-8 w-full rounded border px-2 text-sm"
                  value={editing.priority}
                  onChange={(e) => setEditing({ ...editing, priority: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="col-span-2">
                <label className="text-xs text-muted-foreground">
                  {t('field_synonyms', 'Synonyms (comma separated)')}
                </label>
                <input
                  className="h-8 w-full rounded border px-2 text-sm"
                  value={editing.synonyms}
                  onChange={(e) => setEditing({ ...editing, synonyms: e.target.value })}
                />
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <input
                  id="is_active"
                  type="checkbox"
                  checked={editing.is_active}
                  onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                />
                <label htmlFor="is_active" className="text-xs">
                  {t('status_active', 'Active')}
                </label>
              </div>
            </div>
            <div className="flex justify-between gap-2">
              <div>
                {editing.token_id && (
                  <button
                    onClick={() => {
                      if (confirm(t('confirm_delete', 'Delete this token?'))) {
                        deleteMut.mutate(editing.token_id!)
                      }
                    }}
                    disabled={deleteMut.isPending}
                    className="h-8 px-4 rounded border border-red-200 text-danger text-sm hover:bg-red-50"
                  >
                    {t('btn_delete', 'Delete')}
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditing(null)}
                  className="h-8 px-4 rounded border text-sm hover:bg-muted"
                >
                  {t('btn_cancel', 'Cancel')}
                </button>
                <button
                  onClick={() => saveMut.mutate(editing)}
                  disabled={saveMut.isPending || !editing.token.trim()}
                  className="h-8 px-4 rounded bg-primary text-primary-foreground text-sm disabled:opacity-50"
                >
                  {saveMut.isPending ? t('btn_saving', 'Saving...') : t('btn_save', 'Save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
