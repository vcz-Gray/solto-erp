'use client'

/**
 * PO 처리 로그 패널 — 단계별 진행/오류 + 메타 정보
 * 우측 슬라이드아웃, 5초마다 자동 새로고침 (PARSING/PENDING 상태 시).
 */

import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, Info, AlertTriangle, RefreshCw } from 'lucide-react'
import { useT } from '@/i18n/use-t'
import { SlideOutPanel } from '@solto/ui'
import { getPoProcessingLog, type PoLogEntry } from '@/actions/po'

const LEVEL_ICON = {
  info: <Info className="h-3.5 w-3.5 text-info" />,
  warn: <AlertTriangle className="h-3.5 w-3.5 text-warning" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-danger" />,
}

export function PoLogPanel({
  open,
  onClose,
  poFileId,
  filename,
}: {
  open: boolean
  onClose: () => void
  poFileId: string | null
  filename?: string
}) {
  const t = useT('po')

  const { data, refetch, isFetching } = useQuery({
    queryKey: ['po-log', poFileId],
    enabled: open && !!poFileId,
    queryFn: async () => {
      const r = await getPoProcessingLog({ po_file_id: poFileId! })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
    refetchInterval: (q) => {
      const d = q.state.data as { status?: string } | undefined
      return d?.status === 'PENDING' || d?.status === 'PARSING' ? 2000 : false
    },
  })

  useEffect(() => {
    if (open && poFileId) void refetch()
  }, [open, poFileId, refetch])

  if (!open || !poFileId) return null

  const log: PoLogEntry[] = data?.log ?? []
  const elapsed =
    data?.parse_started_at && data.parse_finished_at
      ? Math.round(
          (new Date(data.parse_finished_at).getTime() - new Date(data.parse_started_at).getTime()) / 1000,
        )
      : data?.parse_started_at
        ? Math.round((Date.now() - new Date(data.parse_started_at).getTime()) / 1000)
        : null

  return (
    <SlideOutPanel
      open={open}
      onClose={onClose}
      title={t('logs_title', 'Processing log')}
      subtitle={filename}
      size="lg"
      headerExtra={
        <button
          onClick={() => void refetch()}
          className="p-1 text-muted-foreground hover:text-foreground"
          title={t('refresh', 'Refresh')}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        </button>
      }
    >
        {/* 메타 */}
        <div className="px-4 py-2 border-b bg-muted/20 text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('log_status', 'Status')}</span>
            <span className="font-medium">{data?.status ?? '-'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('log_method', 'Method')}</span>
            <span className="font-mono">{data?.parse_method ?? '-'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('log_confidence', 'Confidence')}</span>
            <span className="font-mono">
              {data?.parse_confidence != null ? `${(data.parse_confidence * 100).toFixed(0)}%` : '-'}
            </span>
          </div>
          {data?.parse_started_at && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('log_started', 'Started')}</span>
              <span className="font-mono">{new Date(data.parse_started_at).toLocaleTimeString()}</span>
            </div>
          )}
          {elapsed != null && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('log_elapsed', 'Elapsed')}</span>
              <span className="font-mono">{elapsed}s</span>
            </div>
          )}
        </div>

        {/* 에러 메시지 (있으면 강조) */}
        {data?.error_message && (
          <div className="m-3 p-3 rounded border border border-danger bg-danger-soft text-xs space-y-1">
            <div className="flex items-center gap-1 font-semibold text-danger">
              <AlertCircle className="h-3.5 w-3.5" />
              {t('log_error', 'Error')}
            </div>
            <p className="text-danger break-all whitespace-pre-wrap font-mono">{data.error_message}</p>
          </div>
        )}

        {/* 로그 타임라인 */}
        <div className="flex-1 overflow-y-auto p-3">
          {log.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">
              {data?.status === 'PENDING'
                ? t('log_waiting', 'Waiting for parser to start...')
                : t('log_empty', 'No log entries.')}
            </div>
          ) : (
            <ol className="relative border-l border-border ml-2 space-y-3">
              {log.map((e, i) => (
                <li key={i} className="ml-4">
                  <div className="absolute -left-[5px] mt-1 h-2.5 w-2.5 rounded-full bg-card border-2 border-border" />
                  <div className="flex items-center gap-1.5 text-xs">
                    {LEVEL_ICON[e.level] ?? LEVEL_ICON.info}
                    <span className="font-mono text-muted-foreground">{new Date(e.ts).toLocaleTimeString()}</span>
                    <span className="badge-status bg-muted text-[10px]">{e.stage}</span>
                  </div>
                  <p className="text-xs mt-0.5 break-all">{e.message}</p>
                  {e.detail && (
                    <pre className="text-[10px] mt-1 bg-muted/40 rounded p-1.5 font-mono overflow-x-auto max-h-32">
                      {JSON.stringify(e.detail, null, 2)}
                    </pre>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
    </SlideOutPanel>
  )
}
