'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { formatRelativeTime } from '@solto/shared'

interface POFile {
  id: string
  status: string
  received_at: string
  sp_name: string
  filename: string
  format: string
  line_count: number | null
}

const MOCK_PO_FILES: POFile[] = [
  { id: '1', status: 'PENDING', received_at: '2026-04-15T09:23:00Z', sp_name: "D'LUXE", filename: 'PO_1000095063.pdf', format: 'PDF', line_count: null },
  { id: '2', status: 'PENDING', received_at: '2026-04-15T08:45:00Z', sp_name: 'SUPERL', filename: 'EH-2604-00123.xlsx', format: 'XLS', line_count: null },
  { id: '3', status: 'PARSING', received_at: '2026-04-15T08:30:00Z', sp_name: 'POWER LOONG', filename: 'MK_ORDER_0415.jpg', format: 'IMG', line_count: null },
  { id: '4', status: 'PARSED', received_at: '2026-04-14T16:20:00Z', sp_name: 'JS CORPORATION', filename: '1260131-090.xls', format: 'XLS', line_count: 4 },
  { id: '5', status: 'CONFIRMED', received_at: '2026-04-14T14:00:00Z', sp_name: 'DLUXE BATAAN', filename: '1000095063MKTE.pdf', format: 'PDF', line_count: 3 },
  { id: '6', status: 'FAILED', received_at: '2026-04-14T15:50:00Z', sp_name: 'KH EXPORTS', filename: 'MK77382_new.pdf', format: 'PDF', line_count: null },
]

const STATUS_META: Record<string, { icon: string; key: string; color: string }> = {
  PENDING: { icon: '🟡', key: 'status_pending', color: 'badge-yellow' },
  PARSING: { icon: '🔵', key: 'status_parsing', color: 'badge-blue' },
  PARSED: { icon: '🟢', key: 'status_parsed', color: 'badge-green' },
  CONFIRMED: { icon: '✅', key: 'status_confirmed', color: 'badge-green' },
  FAILED: { icon: '🔴', key: 'status_failed', color: 'badge-red' },
}

export default function POInboxPage() {
  const t = useT('po')

  const columns: ErpColumnDef<POFile>[] = [
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_status', 'Status'),
      cell: ({ row }) => {
        const meta = STATUS_META[row.original.status] ?? { icon: '⚪', key: 'status_pending', color: 'badge-gray' }
        return (
          <span className={`badge-status ${meta.color}`}>
            {meta.icon} {t(meta.key)}
          </span>
        )
      },
      meta: { label: t('col_status', 'Status'), align: 'center', width: '110px' },
    },
    {
      id: 'received_at',
      accessorKey: 'received_at',
      header: t('col_received', 'Received'),
      cell: ({ getValue }) => <span className="text-xs">{formatRelativeTime(String(getValue()))}</span>,
      meta: { label: t('col_received', 'Received') },
    },
    {
      id: 'sp_name',
      accessorKey: 'sp_name',
      header: t('col_sp', 'Partner'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_sp', 'Partner') },
    },
    {
      id: 'filename',
      accessorKey: 'filename',
      header: t('col_filename', 'Filename'),
      cell: ({ getValue }) => <span className="text-xs font-mono">{String(getValue())}</span>,
      meta: { label: t('col_filename', 'Filename') },
    },
    {
      id: 'format',
      accessorKey: 'format',
      header: t('col_format', 'Format'),
      cell: ({ getValue }) => (
        <span className="px-1.5 py-0.5 rounded bg-muted text-xs">{String(getValue())}</span>
      ),
      meta: { label: t('col_format', 'Format'), align: 'center' },
    },
    {
      id: 'line_count',
      accessorKey: 'line_count',
      header: t('col_count', 'Lines'),
      cell: ({ getValue }) => <span>{(getValue() as number | null) ?? '-'}</span>,
      meta: { label: t('col_count', 'Lines'), align: 'center' },
    },
    {
      id: 'action',
      header: t('col_action', 'Action'),
      cell: ({ row }) => {
        const s = row.original.status
        if (s === 'PARSED' || s === 'CONFIRMED')
          return <a href="/po/parse" className="text-xs text-primary hover:underline font-medium">{t('action_parse', 'Open parse')} →</a>
        if (s === 'FAILED')
          return <button className="text-xs text-red-500 hover:underline">{t('action_retry', 'Retry')}</button>
        if (s === 'PARSING')
          return <span className="text-xs text-blue-500 animate-pulse">🔵 {t('action_analyzing', 'Analyzing...')}</span>
        if (s === 'PENDING')
          return <button className="text-xs text-primary hover:underline">{t('action_start_parse', 'Start parse')}</button>
        return null
      },
      meta: { label: t('col_action', 'Action'), align: 'center' },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'PO Management')}</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">
            {t('upload_manual', 'Manual upload')}
          </button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">
            {t('gmail_sync', 'Sync Gmail')} 🔄
          </button>
        </div>
      </div>

      <div className="flex gap-6 text-sm text-muted-foreground">
        <span>{t('count_pending', 'Pending {n}', { n: MOCK_PO_FILES.filter((f) => f.status === 'PENDING').length })}</span>
        <span>{t('count_parsing', 'Parsing {n}', { n: MOCK_PO_FILES.filter((f) => f.status === 'PARSING').length })}</span>
        <span>{t('count_completed', 'Completed {n}', { n: MOCK_PO_FILES.filter((f) => ['PARSED', 'CONFIRMED'].includes(f.status)).length })}</span>
        <span className="text-red-500">{t('count_failed', 'Failed {n}', { n: MOCK_PO_FILES.filter((f) => f.status === 'FAILED').length })}</span>
      </div>

      <ErpDataTable
        data={MOCK_PO_FILES}
        columns={columns}
        getRowId={(f) => f.id}
        searchPlaceholder={t('filter_sender', 'Sender')}
      />
    </div>
  )
}
