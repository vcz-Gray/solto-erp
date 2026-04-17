'use client'

import { formatDate } from '@solto/shared'

const MOCK_TRIALS = [
  { id: 1, brand: 'MK', season: 'FA27', item: 'MK SIG SM', color: 'BROWN', trial_num: 2, type: 'ETD', approver: 'Tiffany', status: 'APPROVED', ai_summary: '전 항목 승인. 벌크 진행 가능.', date: '2026-04-10' },
  { id: 2, brand: 'COACH', season: 'FA27', item: 'T-79788-88', color: 'P25888', trial_num: 1, type: 'LAB_DIP', approver: 'Jay', status: 'APPROVED_WITH_COMMENTS', ai_summary: null, date: '2026-04-12', stage: 'LINE_OPENING' },
  { id: 3, brand: 'MK', season: 'FA27', item: 'MK SOLTO SAFFIANO 0.8mm', color: 'NAVY', trial_num: 3, type: 'ETD', approver: 'Amanda', status: 'REJECTED', ai_summary: '옵틱화이트 리젝 — 노란 톤 수정 필요', date: '2026-04-08' },
  { id: 4, brand: 'MK', season: 'SP28', item: 'MK SIG MD', color: 'BLACK', trial_num: 1, type: 'ETD', approver: null, status: 'SUBMITTED', ai_summary: null, date: '2026-04-15' },
]

const STATUS_BADGES: Record<string, { label: string; color: string }> = {
  SUBMITTED: { label: '제출', color: 'badge-blue' },
  APPROVED: { label: '승인', color: 'badge-green' },
  APPROVED_WITH_COMMENTS: { label: '조건부 승인', color: 'badge-yellow' },
  REJECTED: { label: '리젝', color: 'badge-red' },
  CARRY_OVER: { label: '이월', color: 'badge-gray' },
}

export default function TrialsPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">컬러 트라이얼</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">+ 트라이얼 등록</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">MK Comment AI 가져오기</button>
        </div>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-center">상태</th>
              <th className="text-left">브랜드</th>
              <th className="text-left">시즌</th>
              <th className="text-left">단계</th>
              <th className="text-left">아이템</th>
              <th className="text-left">컬러</th>
              <th className="text-center">차수</th>
              <th className="text-left">승인자</th>
              <th className="text-left">날짜</th>
              <th className="text-left">AI 요약</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_TRIALS.map(t => {
              const badge = STATUS_BADGES[t.status] ?? { label: t.status, color: 'bg-gray-100' }
              return (
                <tr key={t.id} className="border-t hover:bg-muted/30 cursor-pointer">
                  <td className="text-center">
                    <span className={`badge-status ${badge.color}`}>{badge.label}</span>
                  </td>
                  <td className="">
                    <span className={`badge-status ${t.brand === 'MK' ? 'badge-blue' : 'badge-purple'}`}>{t.brand}</span>
                  </td>
                  <td className="">{t.season}</td>
                  <td className="text-xs">{'stage' in t ? t.stage : '-'}</td>
                  <td className="font-medium">{t.item}</td>
                  <td className="">{t.color}</td>
                  <td className="text-center">{t.trial_num}{t.type === 'LAB_DIP' ? ' L/DIP' : ' ETD'}</td>
                  <td className="">{t.approver ?? <span className="text-muted-foreground">-</span>}</td>
                  <td className="text-xs">{formatDate(t.date)}</td>
                  <td className="p-2 text-xs max-w-[200px] truncate">
                    {t.ai_summary ? (
                      <span className="text-purple-600" title={t.ai_summary}>🤖 {t.ai_summary}</span>
                    ) : '-'}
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
