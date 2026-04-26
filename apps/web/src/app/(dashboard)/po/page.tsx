'use client'

import { formatRelativeTime } from '@solto/shared'
import { useTranslations } from 'next-intl'

const MOCK_PO_FILES = [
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
  const t = useTranslations('po')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">
            {t('upload_manual')}
          </button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">
            {t('gmail_sync')} 🔄
          </button>
        </div>
      </div>

      <div className="flex gap-6 text-sm text-muted-foreground">
        <span>{t('count_pending', { n: MOCK_PO_FILES.filter((f) => f.status === 'PENDING').length })}</span>
        <span>{t('count_parsing', { n: MOCK_PO_FILES.filter((f) => f.status === 'PARSING').length })}</span>
        <span>{t('count_completed', { n: MOCK_PO_FILES.filter((f) => ['PARSED', 'CONFIRMED'].includes(f.status)).length })}</span>
        <span className="text-red-500">{t('count_failed', { n: MOCK_PO_FILES.filter((f) => f.status === 'FAILED').length })}</span>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="p-2 text-center w-20">{t('col_status')}</th>
              <th className="text-left">{t('col_received')}</th>
              <th className="text-left">{t('col_sp')}</th>
              <th className="text-left">{t('col_filename')}</th>
              <th className="text-center">{t('col_format')}</th>
              <th className="text-center">{t('col_count')}</th>
              <th className="text-center">{t('col_action')}</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_PO_FILES.map((f) => {
              const meta = STATUS_META[f.status] ?? { icon: '⚪', key: 'status_pending', color: 'badge-gray' }
              return (
                <tr key={f.id} className="border-t hover:bg-muted/30 cursor-pointer">
                  <td className="text-center">
                    <span className={`badge-status ${meta.color}`}>
                      {meta.icon} {t(meta.key)}
                    </span>
                  </td>
                  <td className="text-xs">{formatRelativeTime(f.received_at)}</td>
                  <td className="font-medium">{f.sp_name}</td>
                  <td className="p-2 text-xs font-mono">{f.filename}</td>
                  <td className="text-center">
                    <span className="px-1.5 py-0.5 rounded bg-muted text-xs">{f.format}</span>
                  </td>
                  <td className="text-center">{f.line_count ?? '-'}</td>
                  <td className="text-center">
                    {(f.status === 'PARSED' || f.status === 'CONFIRMED') && (
                      <a href="/po/parse" className="text-xs text-primary hover:underline font-medium">{t('action_parse')} →</a>
                    )}
                    {f.status === 'FAILED' && (
                      <button className="text-xs text-red-500 hover:underline">{t('action_retry')}</button>
                    )}
                    {f.status === 'PARSING' && (
                      <span className="text-xs text-blue-500 animate-pulse">🔵 {t('action_analyzing')}</span>
                    )}
                    {f.status === 'PENDING' && (
                      <button className="text-xs text-primary hover:underline">{t('action_start_parse')}</button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
