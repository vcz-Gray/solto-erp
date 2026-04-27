'use client'

/**
 * 변경 이력 패널 — 행 단위 audit log 뷰어
 *
 * 사용처: 우클릭 컨텍스트 메뉴 "변경 이력" → 슬라이드아웃 패널
 * 데이터 형식: 호스트 페이지가 audit_log/order_events 등에서 로드해 events prop으로 전달
 */

import * as React from 'react'
import { X, History as HistoryIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface HistoryEvent {
  id: string
  timestamp: string  // ISO
  actorName: string
  actorRole?: string
  eventType: string  // 'CREATED' | 'STATUS_CHANGED' | 'EDITED' | etc
  description: string
  changes?: { field: string; from?: unknown; to?: unknown }[]
  metadata?: Record<string, unknown>
}

export interface ChangeHistoryPanelProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  events: HistoryEvent[] | null  // null = loading
  emptyMessage?: string
}

export function ChangeHistoryPanel({
  open,
  onClose,
  title,
  subtitle,
  events,
  emptyMessage = 'No history.',
}: ChangeHistoryPanelProps) {
  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />
      <div
        className={cn(
          'fixed top-0 right-0 h-full w-[420px] bg-card border-l shadow-2xl z-50 flex flex-col',
          'animate-in slide-in-from-right duration-200',
        )}
      >
        <div className="flex items-start justify-between p-4 border-b">
          <div className="flex gap-2.5">
            <HistoryIcon className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold">{title}</h3>
              {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-1"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {events === null ? (
            <div className="text-center py-8 text-sm text-muted-foreground">Loading...</div>
          ) : events.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">{emptyMessage}</div>
          ) : (
            <ol className="relative border-l border-border ml-2 space-y-4">
              {events.map((ev) => (
                <li key={ev.id} className="ml-4">
                  <div className="absolute -left-[5px] mt-1 h-2.5 w-2.5 rounded-full bg-primary border-2 border-card" />
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-xs font-semibold">{ev.actorName}</span>
                    {ev.actorRole && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {ev.actorRole}
                      </span>
                    )}
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                      {ev.eventType}
                    </span>
                    <span className="text-[10px] text-muted-foreground ml-auto">
                      {new Date(ev.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{ev.description}</p>
                  {ev.changes && ev.changes.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {ev.changes.map((c, i) => (
                        <div key={i} className="text-[11px] flex items-center gap-1.5 bg-muted/40 rounded px-2 py-1">
                          <code className="font-mono text-muted-foreground">{c.field}</code>
                          <span className="text-muted-foreground line-through">
                            {String(c.from ?? '∅')}
                          </span>
                          <span>→</span>
                          <span className="font-medium">{String(c.to ?? '∅')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </>
  )
}
