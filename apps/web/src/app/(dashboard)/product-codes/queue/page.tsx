'use client'

import { useState, useMemo } from 'react'
import { useT } from '@/i18n/use-t';
import { MOCK_UNMATCHED_QUEUE } from '@/lib/mock-data'
import { formatDate } from '@solto/shared'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'badge-yellow',
  APPROVED: 'badge-green',
  REJECTED: 'badge-red',
}

const CONFIDENCE_COLOR = (confidence: number) => {
  if (confidence >= 0.85) return 'text-green-600'
  if (confidence >= 0.70) return 'text-yellow-600'
  return 'text-red-600'
}

export default function NormalizationQueuePage() {
  const t = useT('product_codes_queue')

  const [statusFilter, setStatusFilter] = useState<'all' | 'PENDING' | 'APPROVED' | 'REJECTED'>('all')
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const filtered = useMemo(
    () =>
      MOCK_UNMATCHED_QUEUE.filter((item) => {
        if (statusFilter !== 'all' && item.status !== statusFilter) return false
        return true
      }),
    [statusFilter],
  )

  const pendingCount = MOCK_UNMATCHED_QUEUE.filter((q) => q.status === 'PENDING').length
  const approvedCount = MOCK_UNMATCHED_QUEUE.filter((q) => q.status === 'APPROVED').length
  const rejectedCount = MOCK_UNMATCHED_QUEUE.filter((q) => q.status === 'REJECTED').length

  const confLabel = (confidence: number): string => {
    if (confidence >= 0.85) return t('conf_auto', 'Auto-match')
    if (confidence >= 0.70) return t('conf_ai', 'AI suggestion')
    return t('conf_manual', 'Manual review')
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title', 'Unmatched Queue')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('subtitle', 'Review and map fabric names that auto-matching missed during PO parsing')}</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <button
          onClick={() => setStatusFilter(statusFilter === 'PENDING' ? 'all' : 'PENDING')}
          className={`card-elevated p-4 text-left transition-colors ${
            statusFilter === 'PENDING' ? 'ring-2 ring-yellow-400' : 'hover:bg-muted/30'
          }`}
        >
          <p className="text-sm text-muted-foreground">{t('kpi_pending', 'Unverified')}</p>
          <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
        </button>
        <button
          onClick={() => setStatusFilter(statusFilter === 'APPROVED' ? 'all' : 'APPROVED')}
          className={`card-elevated p-4 text-left transition-colors ${
            statusFilter === 'APPROVED' ? 'ring-2 ring-green-400' : 'hover:bg-muted/30'
          }`}
        >
          <p className="text-sm text-muted-foreground">{t('kpi_approved', 'Approved')}</p>
          <p className="text-2xl font-bold text-green-600">{approvedCount}</p>
        </button>
        <button
          onClick={() => setStatusFilter(statusFilter === 'REJECTED' ? 'all' : 'REJECTED')}
          className={`card-elevated p-4 text-left transition-colors ${
            statusFilter === 'REJECTED' ? 'ring-2 ring-red-400' : 'hover:bg-muted/30'
          }`}
        >
          <p className="text-sm text-muted-foreground">{t('kpi_rejected', 'Rejected')}</p>
          <p className="text-2xl font-bold text-red-600">{rejectedCount}</p>
        </button>
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <div key={item.id} className="card-elevated overflow-hidden">
            <div
              className={`p-4 cursor-pointer hover:bg-muted/20 transition-colors ${
                item.status === 'PENDING' ? 'border-l-4 border-l-yellow-400' :
                item.status === 'APPROVED' ? 'border-l-4 border-l-green-400' :
                'border-l-4 border-l-red-400'
              }`}
              onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm">{item.original_description}</span>
                    <span className={`badge-status ${STATUS_COLORS[item.status]}`}>{item.status}</span>
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                    <span>SP: {item.source_sp}</span>
                    <span>PO: {item.source_po}</span>
                    <span>{formatDate(item.created_at)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-bold ${CONFIDENCE_COLOR(item.ai_confidence)}`}>
                    {(item.ai_confidence * 100).toFixed(0)}%
                  </span>
                  <p className={`text-xs ${CONFIDENCE_COLOR(item.ai_confidence)}`}>
                    {confLabel(item.ai_confidence)}
                  </p>
                </div>
              </div>
            </div>

            {expandedId === item.id && (
              <div className="border-t bg-muted/10 p-4 space-y-3">
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2">{t('ai_candidates', 'AI suggestions')}</h4>
                  {item.ai_candidates.length === 0 ? (
                    <p className="text-xs text-red-500">{t('no_candidates', 'No matching candidates. Search directly or register new.')}</p>
                  ) : (
                    <div className="space-y-1">
                      {item.ai_candidates.map((candidate, idx) => (
                        <div key={candidate.item_id} className={`flex items-center justify-between p-2 rounded text-xs ${
                          idx === 0 ? 'bg-primary/5 border border-primary/20' : 'bg-muted/30'
                        }`}>
                          <div className="flex items-center gap-2">
                            {idx === 0 && <span className="px-1 py-0.5 rounded bg-primary/10 text-primary text-[10px]">{t('tag_top', 'Top')}</span>}
                            <span className="font-mono font-medium">{candidate.item_id}</span>
                            <span>{candidate.item_name}</span>
                          </div>
                          <span className={`font-bold ${CONFIDENCE_COLOR(candidate.confidence)}`}>
                            {(candidate.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {item.status === 'PENDING' && (
                  <div className="flex gap-2 pt-2">
                    {item.ai_candidates.length > 0 && (
                      <button className="h-8 px-4 rounded bg-green-600 text-white text-xs hover:bg-green-700">
                        {t('btn_approve', 'Approve (→ Alias)')}
                      </button>
                    )}
                    <button className="h-8 px-4 rounded bg-red-50 text-red-600 text-xs hover:bg-red-100 border border-red-200">
                      {t('btn_reject', 'Reject')}
                    </button>
                    <button className="h-8 px-4 rounded border text-xs hover:bg-muted">
                      {t('btn_search_other', 'Search other item')}
                    </button>
                    <button className="h-8 px-4 rounded border text-xs hover:bg-muted">
                      {t('btn_register_new', 'Register new item')}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-lg font-medium">{t('empty_title', 'No items')}</p>
            <p className="text-sm mt-1">{t('empty_subtitle', 'No unmatched items in the selected status.')}</p>
          </div>
        )}
      </div>

      <div className="text-xs text-muted-foreground">{t('footer_note', '※ Approval auto-registers in item_aliases → next PO parse matches automatically. Confidence: ≥85% auto, 70-84% AI suggestion, <70% manual.')}</div>
    </div>
  )
}
