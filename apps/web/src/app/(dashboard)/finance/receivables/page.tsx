'use client'

import { MOCK_RECEIVABLES } from '@/lib/mock-data'
import { formatCurrency, formatDate } from '@solto/shared'

export default function ReceivablesPage() {
  const total = MOCK_RECEIVABLES.reduce((s, r) => s + r.amount, 0)
  const overdue = MOCK_RECEIVABLES.filter(r => r.status === 'OVERDUE')
  const paid = MOCK_RECEIVABLES.filter(r => r.status === 'PAID')

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">물품대 (매출채권)</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">총 미수금</p>
          <p className="text-2xl font-bold">{formatCurrency(total, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">정상</p>
          <p className="text-2xl font-bold text-green-600">{MOCK_RECEIVABLES.filter(r => r.status === 'OPEN').length}건</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">연체 (60일↑)</p>
          <p className="text-2xl font-bold text-red-600">{overdue.length}건</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">결제 완료</p>
          <p className="text-2xl font-bold">{paid.length}건</p>
        </div>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">INV#</th>
              <th className="text-left">거래선</th>
              <th className="text-right">금액</th>
              <th className="text-left">기한</th>
              <th className="text-right">결제액</th>
              <th className="text-center">상태</th>
              <th className="text-right">경과일</th>
              <th className="text-center">액션</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_RECEIVABLES.map(r => (
              <tr key={r.receivable_id} className={`border-t hover:bg-muted/30 ${r.status === 'OVERDUE' ? 'bg-red-50' : ''}`}>
                <td className="cell-mono">{r.invoice_number}</td>
                <td className="font-medium">{r.sp_name}</td>
                <td className="text-right cell-mono">{formatCurrency(r.amount, r.currency)}</td>
                <td className="text-xs">{formatDate(r.due_date)}</td>
                <td className="text-right cell-mono">{formatCurrency(r.paid_amount, r.currency)}</td>
                <td className="text-center">
                  <span className={`badge-status ${
                    r.status === 'PAID' ? 'badge-green' :
                    r.status === 'OVERDUE' ? 'badge-red' :
                    'badge-blue'
                  }`}>
                    {r.status}
                  </span>
                </td>
                <td className="text-right">
                  {r.days_overdue > 0 && <span className="text-red-600 font-medium">{r.days_overdue}일</span>}
                </td>
                <td className="text-center">
                  {r.status !== 'PAID' && (
                    <button className="text-xs text-primary hover:underline">입금 등록</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
