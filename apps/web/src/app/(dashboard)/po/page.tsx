'use client'

/**
 * PO 관리 — D09 Screen 01
 * 라이브 DB(po_files) 직접 연결, Realtime 상태 갱신, 본인 Gmail 동기화, 수동 업로드.
 */

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useQueryState, parseAsString } from 'nuqs'
import { ErpDataTable, type ErpColumnDef, PageHeader, KpiCard, RowActionButton } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { formatDateTime } from '@solto/shared'
import { getPoFiles, getPoStatusCounts, retryParse, cancelPo, deletePo, type PoFileRow } from '@/actions/po'
import { PoUploadButton } from '@/components/po/upload-button'
import { GmailSyncButton } from '@/components/po/gmail-sync-button'
import { PoStatusBadge } from '@/components/po/status-badge'
import { createClient as createBrowserSupabaseClient } from '@solto/supabase/client'
import { toast } from 'sonner'
import { ExternalLink, RefreshCw, Ban, Trash2, ScrollText } from 'lucide-react'
import { PoLogPanel } from '@/components/po/log-panel'

export default function PoPage() {
  const t = useT('po')
  const router = useRouter()
  const qc = useQueryClient()

  const [logTarget, setLogTarget] = useState<{ id: string; filename: string } | null>(null)
  const [statusFilter, setStatusFilter] = useQueryState('status', parseAsString.withDefault('all'))
  const [dateFrom, setDateFrom] = useQueryState('from', parseAsString)
  const [dateTo, setDateTo] = useQueryState('to', parseAsString)

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['po-files', { statusFilter, dateFrom, dateTo }],
    queryFn: async () => {
      const r = await getPoFiles({
        status: statusFilter === 'all' ? undefined : statusFilter,
        date_from: dateFrom ?? undefined,
        date_to: dateTo ?? undefined,
        page: 1,
        pageSize: 200,
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
  })

  const { data: counts } = useQuery({
    queryKey: ['po-counts'],
    queryFn: async () => {
      const r = await getPoStatusCounts({})
      if (!r.success) return { PENDING: 0, PARSING: 0, PARSED: 0, CONFIRMED: 0, FAILED: 0 }
      return r.data
    },
    staleTime: 30_000,
  })

  const items = data?.items ?? []

  // Realtime — po_files 변경 시 invalidate
  useEffect(() => {
    const sb = createBrowserSupabaseClient()
    const ch = sb
      .channel('po_files-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'po_files' }, () => {
        qc.invalidateQueries({ queryKey: ['po-files'] })
        qc.invalidateQueries({ queryKey: ['po-counts'] })
      })
      .subscribe()
    return () => {
      void sb.removeChannel(ch)
    }
  }, [qc])

  // 액션 핸들러
  async function handleRetry(id: string) {
    const r = await retryParse({ po_file_id: id })
    if (!r.success) toast.error(r.error.message)
    else {
      toast.success(t('retry_started', 'Retrying...'))
      qc.invalidateQueries({ queryKey: ['po-files'] })
    }
  }
  async function handleCancel(id: string) {
    const reason = window.prompt(t('cancel_reason', 'Reason for cancellation? (optional)'))
    const r = await cancelPo({ po_file_id: id, reason: reason || undefined })
    if (!r.success) toast.error(r.error.message)
    else {
      toast.success(t('cancelled', 'Cancelled'))
      qc.invalidateQueries({ queryKey: ['po-files'] })
      qc.invalidateQueries({ queryKey: ['po-counts'] })
    }
  }
  async function handleDelete(id: string) {
    if (!confirm(t('confirm_delete', 'Permanently delete this PO file?'))) return
    const r = await deletePo({ po_file_id: id })
    if (!r.success) toast.error(r.error.message)
    else {
      toast.success(t('deleted', 'Deleted'))
      qc.invalidateQueries({ queryKey: ['po-files'] })
      qc.invalidateQueries({ queryKey: ['po-counts'] })
    }
  }

  // PENDING 멈춤 감지: 받은지 3분 지났는데 PENDING이면 stuck 표시
  function isStuck(row: PoFileRow): boolean {
    if (row.status !== 'PENDING') return false
    if (!row.received_at) return false
    return Date.now() - new Date(row.received_at).getTime() > 3 * 60_000
  }

  const columns: ErpColumnDef<PoFileRow>[] = useMemo(
    () => [
      // Actions 컬럼 — sticky left
      {
        id: '__actions',
        header: t('col_actions', 'Actions'),
        cell: ({ row }) => {
          const r = row.original
          const canOpen = r.status === 'PARSED' || r.status === 'CONFIRMED' || r.status === 'PARSING' || r.status === 'PENDING' || r.status === 'FAILED'
          const canRetry = r.status === 'FAILED' || r.status === 'PENDING' || r.status === 'CANCELLED'
          const canCancel = r.status === 'PENDING' || r.status === 'PARSING' || r.status === 'FAILED'
          const canDelete = r.status === 'CANCELLED' || r.status === 'FAILED'
          return (
            <div className="flex items-center gap-1">
              {canOpen && (
                <RowActionButton
                  icon={ExternalLink}
                  tone="primary"
                  label={t('open_parse', 'Open parse view')}
                  onClick={(e) => {
                    e.stopPropagation()
                    router.push(`/po/parse/${r.po_file_id}`)
                  }}
                />
              )}
              <RowActionButton
                icon={ScrollText}
                tone="info"
                label={t('view_logs', 'View processing log')}
                onClick={(e) => {
                  e.stopPropagation()
                  setLogTarget({ id: r.po_file_id, filename: r.original_filename })
                }}
              />
              {canRetry && (
                <RowActionButton
                  icon={RefreshCw}
                  tone="info"
                  label={t('retry_parse', 'Retry parse')}
                  onClick={(e) => {
                    e.stopPropagation()
                    void handleRetry(r.po_file_id)
                  }}
                />
              )}
              {canCancel && (
                <RowActionButton
                  icon={Ban}
                  tone="warning"
                  label={t('cancel', 'Cancel')}
                  onClick={(e) => {
                    e.stopPropagation()
                    void handleCancel(r.po_file_id)
                  }}
                />
              )}
              {canDelete && (
                <RowActionButton
                  icon={Trash2}
                  tone="danger"
                  label={t('delete', 'Delete')}
                  onClick={(e) => {
                    e.stopPropagation()
                    void handleDelete(r.po_file_id)
                  }}
                />
              )}
            </div>
          )
        },
        meta: { label: t('col_actions', 'Actions'), sticky: 'left', width: '130px', align: 'center' },
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: t('col_status', 'Status'),
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <PoStatusBadge status={row.original.status} t={t} />
            {isStuck(row.original) && (
              <span title={t('stuck_hint', 'Stuck >3min — likely Edge Function not deployed or AI key missing. Try Retry or check error.')} className="text-warning text-xs">⚠</span>
            )}
          </div>
        ),
        meta: { label: t('col_status', 'Status'), sticky: 'left', width: '140px', align: 'center' },
      },
      {
        id: 'received_at',
        accessorKey: 'received_at',
        header: t('col_received', 'Received'),
        cell: ({ row }) => (
          <span className="cell-mono text-xs">
            {row.original.received_at ? formatDateTime(row.original.received_at) : '-'}
          </span>
        ),
        meta: { label: t('col_received', 'Received'), width: '140px' },
      },
      {
        id: 'sp_name',
        accessorKey: 'sp_name',
        header: t('col_sp', 'SP'),
        cell: ({ row }) => (
          <span>
            {row.original.sp_name ?? (
              <span className="text-xs text-muted-foreground italic">{t('sp_unknown', 'Unknown')}</span>
            )}
          </span>
        ),
        meta: { label: t('col_sp', 'SP'), width: '180px' },
      },
      {
        id: 'original_filename',
        accessorKey: 'original_filename',
        header: t('col_filename', 'Filename'),
        cell: ({ row }) => <span className="text-xs font-mono">{row.original.original_filename}</span>,
        meta: { label: t('col_filename', 'Filename'), width: '320px' },
      },
      {
        id: 'file_format',
        accessorKey: 'file_format',
        header: t('col_format', 'Format'),
        cell: ({ getValue }) => <span className="badge-status bg-muted text-xs">{String(getValue())}</span>,
        meta: { label: t('col_format', 'Format'), align: 'center', width: '70px' },
      },
      {
        id: 'line_count',
        accessorKey: 'line_count',
        header: t('col_lines', 'Lines'),
        cell: ({ getValue }) => {
          const v = getValue() as number | null
          return <span className="cell-mono">{v == null ? '-' : v}</span>
        },
        meta: { label: t('col_lines', 'Lines'), align: 'right', width: '70px' },
      },
      {
        id: 'parse_method',
        accessorKey: 'parse_method',
        header: t('col_parse_method', 'Method'),
        cell: ({ getValue }) => {
          const v = getValue() as string | null
          return <span className="text-xs">{v ?? '-'}</span>
        },
        meta: { label: t('col_parse_method', 'Method'), align: 'center', width: '90px' },
      },
      {
        id: 'parse_confidence',
        accessorKey: 'parse_confidence',
        header: t('col_confidence', 'Confidence'),
        cell: ({ getValue }) => {
          const v = getValue() as number | null
          if (v == null) return <span className="text-muted-foreground">-</span>
          const pct = Math.round(v * 100)
          const cls = pct >= 85 ? 'text-success' : pct >= 70 ? 'text-warning' : 'text-danger'
          return <span className={`cell-mono ${cls}`}>{pct}%</span>
        },
        meta: { label: t('col_confidence', 'Confidence'), align: 'right', width: '90px' },
      },
      {
        id: 'source',
        accessorKey: 'source',
        header: t('col_source', 'Source'),
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.source === 'GMAIL'
              ? '📧 Gmail'
              : row.original.source === 'MANUAL_UPLOAD'
                ? '⬆️ Manual'
                : (row.original.source ?? '-')}
          </span>
        ),
        meta: { label: t('col_source', 'Source'), align: 'center', width: '110px' },
      },
      {
        id: 'sender_email',
        accessorKey: 'sender_email',
        header: t('col_sender', 'From'),
        cell: ({ getValue }) => (
          <span className="text-xs text-muted-foreground">{(getValue() as string | null) ?? '-'}</span>
        ),
        meta: { label: t('col_sender', 'From'), width: '180px' },
      },
      {
        id: 'error_message',
        accessorKey: 'error_message',
        header: t('col_error', 'Error'),
        cell: ({ getValue }) => {
          const v = getValue() as string | null
          if (!v) return <span className="text-muted-foreground">-</span>
          return (
            <span className="text-xs text-danger truncate" title={v}>
              {v}
            </span>
          )
        },
        meta: { label: t('col_error', 'Error'), width: '200px' },
      },
    ],
    [t],
  )

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('title', 'PO Management')}
        actions={
          <>
            <GmailSyncButton />
            <PoUploadButton />
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard label={t('count_pending', 'Pending')} value={(counts?.PENDING ?? 0).toLocaleString()} tone="warning" />
        <KpiCard label={t('count_parsing', 'Parsing')} value={(counts?.PARSING ?? 0).toLocaleString()} tone="info" />
        <KpiCard label={t('count_parsed', 'Parsed')} value={(counts?.PARSED ?? 0).toLocaleString()} tone="success" />
        <KpiCard label={t('count_confirmed', 'Confirmed')} value={(counts?.CONFIRMED ?? 0).toLocaleString()} tone="success" />
        <KpiCard label={t('count_failed', 'Failed')} value={(counts?.FAILED ?? 0).toLocaleString()} tone="danger" />
      </div>

      <ErpDataTable
        data={items}
        columns={columns}
        getRowId={(p) => p.po_file_id}
        pagination={{ pageSize: 50 }}
        enableKeyboardNav
        enableCellCopy
        enableExcelExport
        excelFilename="po-files"
        urlSync
        onRowDoubleClick={(row) => router.push(`/po/parse/${row.po_file_id}`)}
        contextMenu={[
          {
            label: t('open_parse', 'Open parse view'),
            onClick: (rows) => rows[0] && router.push(`/po/parse/${rows[0].po_file_id}`),
          },
          {
            label: t('view_logs', 'View processing log'),
            onClick: (rows) =>
              rows[0] && setLogTarget({ id: rows[0].po_file_id, filename: rows[0].original_filename }),
          },
          {
            label: t('retry_parse', 'Retry parse'),
            enabled: (rows) =>
              rows[0]?.status === 'FAILED' || rows[0]?.status === 'PENDING' || rows[0]?.status === 'CANCELLED',
            onClick: (rows) => rows[0] && void handleRetry(rows[0].po_file_id),
          },
          { divider: true },
          {
            label: t('cancel', 'Cancel'),
            enabled: (rows) =>
              rows[0]?.status === 'PENDING' || rows[0]?.status === 'PARSING' || rows[0]?.status === 'FAILED',
            onClick: (rows) => rows[0] && void handleCancel(rows[0].po_file_id),
          },
          {
            label: t('delete', 'Delete'),
            enabled: (rows) => rows[0]?.status === 'CANCELLED' || rows[0]?.status === 'FAILED',
            onClick: (rows) => rows[0] && void handleDelete(rows[0].po_file_id),
          },
        ]}
        headerActions={
          <>
            <select
              value={statusFilter ?? 'all'}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="erp-select"
            >
              <option value="all">{t('filter_all_status', 'All status')}</option>
              <option value="PENDING">{t('status_pending', 'Pending')}</option>
              <option value="PARSING">{t('status_parsing', 'Parsing')}</option>
              <option value="PARSED">{t('status_parsed', 'Parsed')}</option>
              <option value="CONFIRMED">{t('status_confirmed', 'Confirmed')}</option>
              <option value="FAILED">{t('status_failed', 'Failed')}</option>
              <option value="CANCELLED">{t('status_cancelled', 'Cancelled')}</option>
            </select>
            <input
              type="date"
              value={dateFrom ?? ''}
              onChange={(e) => setDateFrom(e.target.value || null)}
              className="erp-select"
              title={t('date_from', 'From')}
            />
            <input
              type="date"
              value={dateTo ?? ''}
              onChange={(e) => setDateTo(e.target.value || null)}
              className="erp-select"
              title={t('date_to', 'To')}
            />
          </>
        }
        searchPlaceholder={t('search_placeholder', 'Search filename / SP / sender')}
        footerExtra={
          <p className="text-xs text-muted-foreground">
            {isLoading || isFetching
              ? t('loading', 'Loading...')
              : t('footer_note', 'Double-click a row to open parse view. Realtime updates enabled.')}
          </p>
        }
        emptyState={{
          title: t('empty_title', 'No POs received'),
          description: t('empty_desc', 'Upload manually or sync your Gmail to start.'),
        }}
      />

      <PoLogPanel
        open={!!logTarget}
        onClose={() => setLogTarget(null)}
        poFileId={logTarget?.id ?? null}
        filename={logTarget?.filename}
      />
    </div>
  )
}

