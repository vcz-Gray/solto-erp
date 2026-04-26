'use client'

import { useTranslations } from 'next-intl'
import { formatDate } from '@solto/shared'

const MOCK_TRIALS = [
  { id: 1, brand: 'MK', season: 'FA27', item: 'MK SIG SM', color: 'BROWN', trial_num: 2, type: 'ETD', approver: 'Tiffany', status: 'APPROVED', ai_summary: '전 항목 승인. 벌크 진행 가능.', date: '2026-04-10' },
  { id: 2, brand: 'COACH', season: 'FA27', item: 'T-79788-88', color: 'P25888', trial_num: 1, type: 'LAB_DIP', approver: 'Jay', status: 'APPROVED_WITH_COMMENTS', ai_summary: null, date: '2026-04-12', stage: 'LINE_OPENING' },
  { id: 3, brand: 'MK', season: 'FA27', item: 'MK SOLTO SAFFIANO 0.8mm', color: 'NAVY', trial_num: 3, type: 'ETD', approver: 'Amanda', status: 'REJECTED', ai_summary: '옵틱화이트 리젝 — 노란 톤 수정 필요', date: '2026-04-08' },
  { id: 4, brand: 'MK', season: 'SP28', item: 'MK SIG MD', color: 'BLACK', trial_num: 1, type: 'ETD', approver: null, status: 'SUBMITTED', ai_summary: null, date: '2026-04-15' },
]

const STATUS_KEYS: Record<string, { key: string; color: string }> = {
  SUBMITTED: { key: 'status_submitted', color: 'badge-blue' },
  APPROVED: { key: 'status_approved', color: 'badge-green' },
  APPROVED_WITH_COMMENTS: { key: 'status_approved_comments', color: 'badge-yellow' },
  REJECTED: { key: 'status_rejected', color: 'badge-red' },
  CARRY_OVER: { key: 'status_carry_over', color: 'badge-gray' },
}

export default function TrialsPage() {
  const t = useTranslations('trials')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('register')}</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('import_comments')}</button>
        </div>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-center">{t('col_status')}</th>
              <th className="text-left">{t('col_brand')}</th>
              <th className="text-left">{t('col_season')}</th>
              <th className="text-left">{t('col_stage')}</th>
              <th className="text-left">{t('col_item')}</th>
              <th className="text-left">{t('col_color')}</th>
              <th className="text-center">{t('col_trial_num')}</th>
              <th className="text-left">{t('col_approver')}</th>
              <th className="text-left">{t('col_date')}</th>
              <th className="text-left">{t('col_ai_summary')}</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_TRIALS.map((row) => {
              const meta = STATUS_KEYS[row.status] ?? { key: 'status_submitted', color: 'bg-gray-100' }
              return (
                <tr key={row.id} className="border-t hover:bg-muted/30 cursor-pointer">
                  <td className="text-center">
                    <span className={`badge-status ${meta.color}`}>{t(meta.key)}</span>
                  </td>
                  <td>
                    <span className={`badge-status ${row.brand === 'MK' ? 'badge-blue' : 'badge-purple'}`}>{row.brand}</span>
                  </td>
                  <td>{row.season}</td>
                  <td className="text-xs">{'stage' in row ? row.stage : '-'}</td>
                  <td className="font-medium">{row.item}</td>
                  <td>{row.color}</td>
                  <td className="text-center">{row.trial_num}{row.type === 'LAB_DIP' ? ' L/DIP' : ' ETD'}</td>
                  <td>{row.approver ?? <span className="text-muted-foreground">-</span>}</td>
                  <td className="text-xs">{formatDate(row.date)}</td>
                  <td className="p-2 text-xs max-w-[200px] truncate">
                    {row.ai_summary ? (
                      <span className="text-purple-600" title={row.ai_summary}>🤖 {row.ai_summary}</span>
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
