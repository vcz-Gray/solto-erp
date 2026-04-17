'use client'

import { formatCurrency, formatDate } from '@solto/shared'

const MOCK_DEBIT_NOTES = [
  { id: 1, type: 'DTP_SAMPLE', from: 'SKS VN', to: 'SOLTO KR', amount: 2340, currency: 'USD', period: '2026-03', status: 'ISSUED' },
  { id: 2, type: 'DTP_BULK', from: 'SKS VN', to: 'SOLTO KR', amount: 15670, currency: 'USD', period: '2026-03', status: 'DRAFT' },
  { id: 3, type: 'DESIGN', from: 'SKS VN', to: 'SOLTO KR', amount: 890, currency: 'USD', period: '2026-03', status: 'PAID' },
  { id: 4, type: 'RECOLOR', from: 'FULIN', to: 'SOLTO KR', amount: 450, currency: 'USD', period: '2026-02', status: 'ISSUED' },
]

const TYPE_LABELS: Record<string, string> = {
  DTP_SAMPLE: 'DTP 샘플', DTP_BULK: 'DTP 벌크', DESIGN: '디자인', RECOLOR: '리컬러',
}
const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'badge-gray', ISSUED: 'badge-blue', PAID: 'badge-green',
}

export default function DebitNotesPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Debit Note (VN→KR 내부 비용)</h1>
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">+ Debit Note 생성</button>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">유형</th>
              <th className="text-left">청구 법인</th>
              <th className="text-left">피청구 법인</th>
              <th className="text-right">금액</th>
              <th className="text-left">기간</th>
              <th className="text-center">상태</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_DEBIT_NOTES.map(dn => (
              <tr key={dn.id} className="">
                <td className=""><span className="px-1.5 py-0.5 rounded bg-muted text-xs">{TYPE_LABELS[dn.type]}</span></td>
                <td className="">{dn.from}</td>
                <td className="">{dn.to}</td>
                <td className="text-right cell-mono">{formatCurrency(dn.amount, dn.currency)}</td>
                <td className="">{dn.period}</td>
                <td className="text-center">
                  <span className={`badge-status ${STATUS_COLORS[dn.status] ?? ''}`}>{dn.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
