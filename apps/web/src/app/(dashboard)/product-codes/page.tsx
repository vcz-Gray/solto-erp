'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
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
  const t = useTranslations('product_codes')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [editingToken, setEditingToken] = useState<MockTokenDictItem | null>(null)

  const filtered = useMemo(
    () =>
      MOCK_TOKEN_DICTIONARY.filter((tk) => {
        if (categoryFilter !== 'all' && tk.category !== categoryFilter) return false
        if (search) {
          const s = search.toLowerCase()
          return (
            tk.token.toLowerCase().includes(s) ||
            tk.normalized_form.toLowerCase().includes(s) ||
            tk.synonyms.some((syn) => syn.toLowerCase().includes(s))
          )
        }
        return true
      }).sort((a, b) => b.priority - a.priority),
    [search, categoryFilter],
  )

  const categoryStats = useMemo(() => {
    const stats = new Map<string, number>()
    for (const tk of MOCK_TOKEN_DICTIONARY) {
      stats.set(tk.category, (stats.get(tk.category) ?? 0) + 1)
    }
    return stats
  }, [])

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('subtitle')}</p>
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
            {pendingCount > 0 ? t('match_needed', { n: pendingCount }) : t('no_unmatched')}
          </Link>
          <button className="erp-btn-primary">{t('new_code')}</button>
          <button className="erp-btn-secondary">{t('export_excel')}</button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {TOKEN_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(categoryFilter === cat ? 'all' : cat)}
            className={`px-3 py-1.5 rounded-full text-xs transition-colors ${
              categoryFilter === cat
                ? (CATEGORY_COLORS[cat] ?? 'bg-gray-200')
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
            {t('filter_clear')}
          </button>
        )}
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
        <span className="text-xs text-muted-foreground">
          {t('count_total', { n: filtered.length, total: MOCK_TOKEN_DICTIONARY.length })}
        </span>
      </div>

      <div className="card-elevated overflow-x-auto">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">{t('col_token')}</th>
              <th className="text-left">{t('col_category')}</th>
              <th className="text-left">{t('col_normalized')}</th>
              <th className="text-left">{t('col_synonyms')}</th>
              <th className="text-right">{t('col_priority')}</th>
              <th className="text-center">{t('col_status')}</th>
              <th className="text-center">{t('col_action')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((token) => (
              <tr key={token.id}>
                <td className="p-2 font-mono font-bold">{token.token}</td>
                <td>
                  <span className={`badge-status ${CATEGORY_COLORS[token.category] ?? 'bg-gray-100'}`}>
                    {token.category}
                  </span>
                </td>
                <td className="cell-mono">{token.normalized_form}</td>
                <td>
                  <div className="flex gap-1 flex-wrap">
                    {token.synonyms.map((syn) => (
                      <span key={syn} className="badge-status bg-muted">{syn}</span>
                    ))}
                  </div>
                </td>
                <td className="text-right">
                  <span className={`badge-status font-mono ${
                    token.priority >= 10 ? 'bg-red-50 text-red-600'
                      : token.priority >= 5 ? 'bg-yellow-50 text-yellow-600'
                      : 'bg-gray-50 text-gray-600'
                  }`}>
                    {token.priority}
                  </span>
                </td>
                <td className="text-center">
                  <span className={`badge-status ${token.is_active ? 'badge-green' : 'bg-gray-100 text-gray-500'}`}>
                    {token.is_active ? t('status_active') : t('status_inactive')}
                  </span>
                </td>
                <td className="text-center">
                  <button onClick={() => setEditingToken(token)} className="text-xs text-primary hover:underline">
                    {t('btn_edit')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingToken && (
        <div
          className="fixed inset-0 bg-black/30 flex items-center justify-center z-50"
          onClick={() => setEditingToken(null)}
        >
          <div
            className="bg-background rounded-lg border shadow-lg p-6 w-[480px] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold">{t('edit_title', { token: editingToken.token })}</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs text-muted-foreground">{t('col_token')}</label>
                <input className="h-8 w-full rounded border px-2 text-sm" defaultValue={editingToken.token} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">{t('col_category')}</label>
                <select className="h-8 w-full rounded border px-2 text-sm" defaultValue={editingToken.category}>
                  {TOKEN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">{t('col_normalized')}</label>
                <input className="h-8 w-full rounded border px-2 text-sm" defaultValue={editingToken.normalized_form} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">{t('col_priority')}</label>
                <input type="number" className="h-8 w-full rounded border px-2 text-sm" defaultValue={editingToken.priority} />
              </div>
              <div className="col-span-2">
                <label className="text-xs text-muted-foreground">{t('field_synonyms')}</label>
                <input className="h-8 w-full rounded border px-2 text-sm" defaultValue={editingToken.synonyms.join(', ')} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEditingToken(null)}
                className="h-8 px-4 rounded border text-sm hover:bg-muted"
              >
                {t('btn_cancel')}
              </button>
              <button
                onClick={() => setEditingToken(null)}
                className="h-8 px-4 rounded bg-primary text-primary-foreground text-sm"
              >
                {t('btn_save')}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="text-xs text-muted-foreground">{t('footer_note')}</div>
    </div>
  )
}
