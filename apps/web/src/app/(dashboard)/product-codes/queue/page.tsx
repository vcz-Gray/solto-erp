'use client'

import { useState, useMemo } from 'react'
import { toast } from 'sonner'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useT } from '@/i18n/use-t'
import {
  listQueue,
  approveQueueItem,
  rejectQueueItem,
  type QueueRow,
} from '@/actions/product-codes'
import { formatDate } from '@solto/shared'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'badge-yellow',
  APPROVED: 'badge-green',
  REJECTED: 'badge-red',
}

const CONFIDENCE_COLOR = (confidence: number) => {
  if (confidence >= 0.85) return 'text-success'
  if (confidence >= 0.7) return 'text-warning'
  return 'text-danger'
}

type StatusFilter = 'all' | 'PENDING' | 'APPROVED' | 'REJECTED'

export default function NormalizationQueuePage() {
  const t = useT('product_codes_queue')
  const qc = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('PENDING')
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [page, setPage] = useState(1)
  const pageSize = 30

  const { data: queueRes, isLoading } = useQuery({
    queryKey: ['queue', statusFilter, page],
    queryFn: () => listQueue({ status: statusFilter, page, pageSize }),
  })
  const items: QueueRow[] = queueRes?.success ? queueRes.data.items : []
  const total = queueRes?.success ? queueRes.data.total : 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  const { data: kpiRes } = useQuery({
    queryKey: ['queue-kpi'],
    queryFn: async () => {
      const [p, a, r] = await Promise.all([
        listQueue({ status: 'PENDING', page: 1, pageSize: 1 }),
        listQueue({ status: 'APPROVED', page: 1, pageSize: 1 }),
        listQueue({ status: 'REJECTED', page: 1, pageSize: 1 }),
      ])
      return {
        pending: p.success ? p.data.total : 0,
        approved: a.success ? a.data.total : 0,
        rejected: r.success ? r.data.total : 0,
      }
    },
  })
  const pendingCount = kpiRes?.pending ?? 0
  const approvedCount = kpiRes?.approved ?? 0
  const rejectedCount = kpiRes?.rejected ?? 0

  const approveMut = useMutation({
    mutationFn: async (input: { queue_id: number; item_id: string }) => {
      const r = await approveQueueItem({ ...input, register_alias: true })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      toast.success(t('approved', 'Approved & alias registered'))
      qc.invalidateQueries({ queryKey: ['queue'] })
      qc.invalidateQueries({ queryKey: ['queue-kpi'] })
      qc.invalidateQueries({ queryKey: ['queue-pending-count'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const rejectMut = useMutation({
    mutationFn: async (input: { queue_id: number; reason?: string }) => {
      const r = await rejectQueueItem(input)
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      toast.success(t('rejected', 'Rejected'))
      qc.invalidateQueries({ queryKey: ['queue'] })
      qc.invalidateQueries({ queryKey: ['queue-kpi'] })
      qc.invalidateQueries({ queryKey: ['queue-pending-count'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const confLabel = (c: number) => {
    if (c >= 0.85) return t('conf_auto', 'Auto-match')
    if (c >= 0.7) return t('conf_ai', 'AI suggestion')
    return t('conf_manual', 'Manual review')
  }

  const setFilter = (s: StatusFilter) => {
    setStatusFilter(s)
    setPage(1)
    setExpandedId(null)
  }

  const filtered = useMemo(() => items, [items])

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title', 'Unmatched Queue')}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('subtitle', 'Review descriptions that PO auto-matching missed (D06 §3.2 Step 4)')}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <button
          onClick={() => setFilter(statusFilter === 'PENDING' ? 'all' : 'PENDING')}
          className={`card-elevated p-4 text-left transition-colors ${
            statusFilter === 'PENDING' ? 'ring-2 ring-yellow-400' : 'hover:bg-muted/30'
          }`}
        >
          <p className="text-sm text-muted-foreground">{t('kpi_pending', 'Unverified')}</p>
          <p className="text-2xl font-bold text-warning">{pendingCount}</p>
        </button>
        <button
          onClick={() => setFilter(statusFilter === 'APPROVED' ? 'all' : 'APPROVED')}
          className={`card-elevated p-4 text-left transition-colors ${
            statusFilter === 'APPROVED' ? 'ring-2 ring-green-400' : 'hover:bg-muted/30'
          }`}
        >
          <p className="text-sm text-muted-foreground">{t('kpi_approved', 'Approved')}</p>
          <p className="text-2xl font-bold text-success">{approvedCount}</p>
        </button>
        <button
          onClick={() => setFilter(statusFilter === 'REJECTED' ? 'all' : 'REJECTED')}
          className={`card-elevated p-4 text-left transition-colors ${
            statusFilter === 'REJECTED' ? 'ring-2 ring-red-400' : 'hover:bg-muted/30'
          }`}
        >
          <p className="text-sm text-muted-foreground">{t('kpi_rejected', 'Rejected')}</p>
          <p className="text-2xl font-bold text-danger">{rejectedCount}</p>
        </button>
      </div>

      <div className="space-y-3">
        {isLoading && (
          <div className="text-center py-8 text-muted-foreground text-sm">{t('loading', 'Loading...')}</div>
        )}

        {filtered.map((item) => {
          const topConf = item.suggested_score ?? item.suggestions?.[0]?.similarity ?? 0
          return (
            <div key={item.queue_id} className="card-elevated overflow-hidden">
              <div
                className={`p-4 cursor-pointer hover:bg-muted/20 transition-colors ${
                  item.status === 'PENDING'
                    ? 'border-l-4 border-l-yellow-400'
                    : item.status === 'APPROVED'
                      ? 'border-l-4 border-l-green-400'
                      : 'border-l-4 border-l-red-400'
                }`}
                onClick={() => setExpandedId(expandedId === item.queue_id ? null : item.queue_id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm">{item.raw_description}</span>
                      {item.raw_color && (
                        <span className="text-xs text-muted-foreground">/ {item.raw_color}</span>
                      )}
                      <span className={`badge-status ${STATUS_COLORS[item.status]}`}>{item.status}</span>
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                      <span>SP: {item.sp_name ?? item.source_sp_id ?? '-'}</span>
                      {item.source_brand && <span>Brand: {item.source_brand}</span>}
                      <span>{formatDate(item.created_at)}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-sm font-bold ${CONFIDENCE_COLOR(topConf)}`}>
                      {(topConf * 100).toFixed(0)}%
                    </span>
                    <p className={`text-xs ${CONFIDENCE_COLOR(topConf)}`}>{confLabel(topConf)}</p>
                  </div>
                </div>
              </div>

              {expandedId === item.queue_id && (
                <div className="border-t bg-muted/10 p-4 space-y-3">
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground mb-2">
                      {t('ai_candidates', 'AI suggestions')}
                    </h4>
                    {!item.suggestions || item.suggestions.length === 0 ? (
                      <p className="text-xs text-red-500">
                        {t('no_candidates', 'No candidates. Search items manually.')}
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {item.suggestions.map((candidate, idx) => (
                          <div
                            key={`${candidate.item_id}-${idx}`}
                            className={`flex items-center justify-between p-2 rounded text-xs ${
                              idx === 0 ? 'bg-primary/5 border border-primary/20' : 'bg-muted/30'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {idx === 0 && (
                                <span className="px-1 py-0.5 rounded bg-primary/10 text-primary text-[10px]">
                                  {t('tag_top', 'Top')}
                                </span>
                              )}
                              <span className="font-mono font-medium">{candidate.item_id}</span>
                              <span>{candidate.item_name}</span>
                              {candidate.reason && (
                                <span className="text-muted-foreground">({candidate.reason})</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`font-bold ${CONFIDENCE_COLOR(candidate.similarity)}`}>
                                {(candidate.similarity * 100).toFixed(0)}%
                              </span>
                              {item.status === 'PENDING' && !candidate.item_id.startsWith('__pattern:') && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    approveMut.mutate({ queue_id: item.queue_id, item_id: candidate.item_id })
                                  }}
                                  disabled={approveMut.isPending}
                                  className="h-6 px-2 rounded bg-green-600 text-white text-[10px] hover:bg-green-700 disabled:opacity-50"
                                >
                                  {t('btn_pick', 'Approve')}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {item.status === 'PENDING' && (
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => {
                          const reason = prompt(t('prompt_reject_reason', 'Rejection reason (optional)')) ?? undefined
                          rejectMut.mutate({ queue_id: item.queue_id, reason })
                        }}
                        disabled={rejectMut.isPending}
                        className="h-8 px-4 rounded bg-red-50 text-danger text-xs hover:bg-red-100 border border-red-200 disabled:opacity-50"
                      >
                        {t('btn_reject', 'Reject')}
                      </button>
                    </div>
                  )}

                  {item.status !== 'PENDING' && (
                    <div className="text-xs text-muted-foreground space-y-1">
                      {item.resolved_item_id && (
                        <p>
                          {t('resolved_item', 'Resolved item')}: <span className="font-mono">{item.resolved_item_id}</span>
                        </p>
                      )}
                      {item.rejection_reason && (
                        <p>
                          {t('rejection_reason', 'Reason')}: {item.rejection_reason}
                        </p>
                      )}
                      {item.resolved_at && <p>{formatDate(item.resolved_at)}</p>}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-lg font-medium">{t('empty_title', 'No items')}</p>
            <p className="text-sm mt-1">{t('empty_subtitle', 'Nothing in the selected status.')}</p>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 text-sm">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="h-8 px-3 rounded border disabled:opacity-50"
          >
            ← {t('prev', 'Prev')}
          </button>
          <span className="text-muted-foreground">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="h-8 px-3 rounded border disabled:opacity-50"
          >
            {t('next', 'Next')} →
          </button>
        </div>
      )}

      <div className="text-xs text-muted-foreground">
        {t(
          'footer_note',
          '※ Approval auto-registers item_aliases → next PO parse matches automatically. Confidence: ≥85% auto, 70-84% AI suggestion, <70% manual.',
        )}
      </div>
    </div>
  )
}
