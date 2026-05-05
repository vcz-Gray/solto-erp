'use client'

/**
 * 컬러 검색 모달 — item_id가 있으면 그 아이템의 컬러만 표시
 */

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink, Search, X } from 'lucide-react'
import { searchColors } from '@/actions/po'
import { useT } from '@/i18n/use-t'

export interface ColorHit {
  color_id: string
  color_name_en: string | null
  color_name_zh_cn: string | null
  item_id: string
  pantone_code?: string | null
}

export function ColorSearchModal({
  open,
  onClose,
  onSelect,
  itemId,
  initialQuery,
}: {
  open: boolean
  onClose: () => void
  onSelect: (c: ColorHit) => void
  itemId?: string | null
  initialQuery?: string
}) {
  const t = useT('po_parse')
  const [q, setQ] = useState(initialQuery ?? '')

  useEffect(() => {
    if (open) setQ(initialQuery ?? '')
  }, [open, initialQuery])

  const { data, isFetching } = useQuery({
    queryKey: ['color-search', q, itemId],
    enabled: open && q.length >= 1,
    queryFn: async () => {
      const r = await searchColors({ query: q, item_id: itemId ?? undefined, limit: 50 })
      if (!r.success) throw new Error(r.error.message)
      return r.data as ColorHit[]
    },
  })

  const params = new URLSearchParams()
  if (q.trim()) params.set('q', q.trim())
  if (itemId) params.set('item_id', itemId)
  const masterHref = `/master/colors${params.size > 0 ? `?${params.toString()}` : ''}`

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-card rounded-xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">{t('search_color', 'Search Color')}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoFocus
              placeholder={t('color_search_placeholder', 'Color name (English / Chinese)...')}
              className="erp-select w-full pl-10"
            />
          </div>
          {itemId && (
            <p className="text-xs text-muted-foreground mt-1">
              {t('limited_to_item', 'Filtering by item: ')}
              <span className="font-mono">{itemId}</span>
            </p>
          )}
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {isFetching ? (
            <div className="text-center py-8 text-muted-foreground text-sm">{t('searching', 'Searching...')}</div>
          ) : data && data.length > 0 ? (
            <ul className="divide-y">
              {data.map((c) => (
                <li key={c.color_id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(c)
                      onClose()
                    }}
                    className="w-full text-left p-3 hover:bg-muted/40 rounded"
                  >
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="font-medium">{c.color_name_en ?? c.color_id}</p>
                        {c.color_name_zh_cn && (
                          <p className="text-xs text-muted-foreground">{c.color_name_zh_cn}</p>
                        )}
                      </div>
                      <div className="text-xs font-mono text-muted-foreground">
                        {c.pantone_code ?? c.color_id}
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
                {t('open_color_master', 'Open Color Master')}
              </a>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              {t('search_hint', 'Type to search colors.')}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground">
          <span>{t('color_master_hint', 'Missing color? Register it under the selected item, then search again.')}</span>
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
