'use client'

/**
 * 아이템 검색 모달 — D09 §2.4.4
 */

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, Search, X } from 'lucide-react'
import { searchItems } from '@/actions/po'
import { useT } from '@/i18n/use-t'

export interface ItemHit {
  item_id: string
  common_name: string | null
  material_type?: string | null
  thickness_mm?: number | null
}

export function ItemSearchModal({
  open,
  onClose,
  onSelect,
  initialQuery,
}: {
  open: boolean
  onClose: () => void
  onSelect: (item: ItemHit) => void
  initialQuery?: string
}) {
  const t = useT('po_parse')
  const [q, setQ] = useState(initialQuery ?? '')

  useEffect(() => {
    if (open) setQ(initialQuery ?? '')
  }, [open, initialQuery])

  const { data, isFetching } = useQuery({
    queryKey: ['item-search', q],
    enabled: open && q.length >= 1,
    queryFn: async () => {
      const r = await searchItems({ query: q, limit: 50 })
      if (!r.success) throw new Error(r.error.message)
      return r.data as ItemHit[]
    },
  })

  const masterHref = `/master/items${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-card rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">{t('search_item', 'Search Item')}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoFocus
              placeholder={t('search_placeholder', 'Search by item code or name...')}
              className="erp-select w-full pl-10"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {isFetching ? (
            <div className="text-center py-8 text-muted-foreground text-sm">{t('searching', 'Searching...')}</div>
          ) : data && data.length > 0 ? (
            <ul className="divide-y">
              {data.map((it) => (
                <li key={it.item_id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(it)
                      onClose()
                    }}
                    className="w-full text-left p-3 hover:bg-muted/40 rounded transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{it.common_name ?? it.item_id}</p>
                        <p className="text-xs text-muted-foreground font-mono">{it.item_id}</p>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {it.material_type} {it.thickness_mm != null && `· ${it.thickness_mm}mm`}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          ) : q.length > 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center text-sm">
              <p className="text-muted-foreground">{t('no_results', 'No matches.')}</p>
              <a
                href={masterHref}
                target="_blank"
                rel="noopener noreferrer"
                className="erp-btn-secondary inline-flex items-center gap-1.5"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t('open_item_master', 'Open Item Master')}
              </a>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              {t('search_hint', 'Type to search items.')}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground">
          <span>{t('item_master_hint', 'Missing item? Register it in Item Master, then search again.')}</span>
          <a
            href={masterHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            {t('open_master', 'Open master')}
          </a>
        </div>
      </div>
    </div>
  )
}
