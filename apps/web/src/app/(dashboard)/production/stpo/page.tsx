'use client'

import { formatDate, formatNumber, formatCurrency } from '@solto/shared'

const MOCK_STPO = [
  { po_id: 'STPO-26-001', factory: '유성', item: 'MK SIG SM', color: 'BROWN', total_qty: 500, stock_qty: 50, status: 'COMPLETED', issued_date: '2026-02-01' },
  { po_id: 'STPO-26-002', factory: 'FULIN', item: 'T-83809-92', color: 'SIGCTEXT BROWN', total_qty: 5, stock_qty: 0, status: 'COMPLETED', issued_date: '2026-01-10' },
  { po_id: 'STPO-26-003', factory: '유성', item: 'MK SIG SM', color: 'BLACK', total_qty: 1000, stock_qty: 0, status: 'IN_PRODUCTION', issued_date: '2026-03-15' },
  { po_id: 'STPO-26-010', factory: '유성', item: 'MK SIG SM', color: 'BLACK', total_qty: 3000, stock_qty: 200, status: 'ISSUED', issued_date: '2026-04-05' },
]

const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'badge-gray',
  ISSUED: 'badge-blue',
  IN_PRODUCTION: 'badge-yellow',
  COMPLETED: 'badge-green',
}

export default function STPOPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">STPO (공장 발주)</h1>
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">
          + 새 STPO 생성
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {['DRAFT', 'ISSUED', 'IN_PRODUCTION', 'COMPLETED'].map(status => (
          <div key={status} className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">{status}</p>
            <p className="text-2xl font-bold">{MOCK_STPO.filter(s => s.status === status).length}건</p>
          </div>
        ))}
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">STPO#</th>
              <th className="text-left">공장</th>
              <th className="text-left">아이템</th>
              <th className="text-left">컬러</th>
              <th className="text-right">총수량(m)</th>
              <th className="text-right">ML소진(m)</th>
              <th className="text-right">신규생산(m)</th>
              <th className="text-left">발행일</th>
              <th className="text-center">상태</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_STPO.map(s => (
              <tr key={s.po_id} className="">
                <td className="p-2 font-mono text-xs font-medium">{s.po_id}</td>
                <td className="">{s.factory}</td>
                <td className="">{s.item}</td>
                <td className="">{s.color}</td>
                <td className="text-right cell-mono">{formatNumber(s.total_qty)}</td>
                <td className="text-right cell-mono">
                  {s.stock_qty > 0 ? <span className="text-blue-600">{formatNumber(s.stock_qty)}</span> : '-'}
                </td>
                <td className="text-right cell-mono">{formatNumber(s.total_qty - s.stock_qty)}</td>
                <td className="text-xs">{formatDate(s.issued_date)}</td>
                <td className="text-center">
                  <span className={`badge-status ${STATUS_COLORS[s.status] ?? 'bg-gray-100'}`}>
                    {s.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
