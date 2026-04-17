'use client'

import { formatDate, formatRelativeTime } from '@solto/shared'

const MOCK_PO_FILES = [
  { id: '1', status: 'PENDING', received_at: '2026-04-15T09:23:00Z', sp_name: "D'LUXE", filename: 'PO_1000095063.pdf', format: 'PDF', line_count: null },
  { id: '2', status: 'PENDING', received_at: '2026-04-15T08:45:00Z', sp_name: 'SUPERL', filename: 'EH-2604-00123.xlsx', format: 'XLS', line_count: null },
  { id: '3', status: 'PARSING', received_at: '2026-04-15T08:30:00Z', sp_name: 'POWER LOONG', filename: 'MK_ORDER_0415.jpg', format: 'IMG', line_count: null },
  { id: '4', status: 'PARSED', received_at: '2026-04-14T16:20:00Z', sp_name: 'JS CORPORATION', filename: '1260131-090.xls', format: 'XLS', line_count: 4 },
  { id: '5', status: 'CONFIRMED', received_at: '2026-04-14T14:00:00Z', sp_name: 'DLUXE BATAAN', filename: '1000095063MKTE.pdf', format: 'PDF', line_count: 3 },
  { id: '6', status: 'FAILED', received_at: '2026-04-14T15:50:00Z', sp_name: 'KH EXPORTS', filename: 'MK77382_new.pdf', format: 'PDF', line_count: null },
]

const STATUS_CONFIG: Record<string, { icon: string; label: string; color: string }> = {
  PENDING: { icon: '🟡', label: '대기', color: 'badge-yellow' },
  PARSING: { icon: '🔵', label: '파싱중', color: 'badge-blue' },
  PARSED: { icon: '🟢', label: '완료', color: 'badge-green' },
  CONFIRMED: { icon: '✅', label: '확정', color: 'badge-green' },
  FAILED: { icon: '🔴', label: '실패', color: 'badge-red' },
}

export default function POInboxPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">PO 수신함</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">
            수동 업로드
          </button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">
            Gmail 동기화 🔄
          </button>
        </div>
      </div>

      <div className="flex gap-6 text-sm text-muted-foreground">
        <span>대기 {MOCK_PO_FILES.filter(f => f.status === 'PENDING').length}건</span>
        <span>파싱중 {MOCK_PO_FILES.filter(f => f.status === 'PARSING').length}건</span>
        <span>완료 {MOCK_PO_FILES.filter(f => ['PARSED', 'CONFIRMED'].includes(f.status)).length}건</span>
        <span className="text-red-500">실패 {MOCK_PO_FILES.filter(f => f.status === 'FAILED').length}건</span>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="p-2 text-center w-20">상태</th>
              <th className="text-left">수신일</th>
              <th className="text-left">거래선</th>
              <th className="text-left">파일명</th>
              <th className="text-center">형식</th>
              <th className="text-center">건수</th>
              <th className="text-center">액션</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_PO_FILES.map(f => {
              const cfg = STATUS_CONFIG[f.status] ?? { icon: '⚪', label: f.status, color: 'badge-gray' }
              return (
                <tr key={f.id} className="border-t hover:bg-muted/30 cursor-pointer">
                  <td className="text-center">
                    <span className={`badge-status ${cfg.color}`}>
                      {cfg.icon} {cfg.label}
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
                      <a href="/po/parse" className="text-xs text-primary hover:underline font-medium">파싱 확인 →</a>
                    )}
                    {f.status === 'FAILED' && (
                      <button className="text-xs text-red-500 hover:underline">재시도</button>
                    )}
                    {f.status === 'PARSING' && (
                      <span className="text-xs text-blue-500 animate-pulse">🔵 분석 중...</span>
                    )}
                    {f.status === 'PENDING' && (
                      <button className="text-xs text-primary hover:underline">파싱 시작</button>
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
