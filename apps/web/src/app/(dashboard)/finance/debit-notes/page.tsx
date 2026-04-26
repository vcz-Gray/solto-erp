'use client'

import { useTranslations } from 'next-intl'
import { formatCurrency } from '@solto/shared'

const MOCK_DEBIT_NOTES = [
  { id: 1, type: 'DTP_SAMPLE', from: 'SKS VN', to: 'SOLTO KR', amount: 2340, currency: 'USD', period: '2026-03', status: 'ISSUED' },
  { id: 2, type: 'DTP_BULK', from: 'SKS VN', to: 'SOLTO KR', amount: 15670, currency: 'USD', period: '2026-03', status: 'DRAFT' },
  { id: 3, type: 'DESIGN', from: 'SKS VN', to: 'SOLTO KR', amount: 890, currency: 'USD', period: '2026-03', status: 'PAID' },
  { id: 4, type: 'RECOLOR', from: 'FULIN', to: 'SOLTO KR', amount: 450, currency: 'USD', period: '2026-02', status: 'ISSUED' },
]

const TYPE_KEYS: Record<string, string> = {
  DTP_SAMPLE: 'type_dtp_sample',
  DTP_BULK: 'type_dtp_bulk',
  DESIGN: 'type_design',
  RECOLOR: 'type_recolor',
}
const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'badge-gray',
  ISSUED: 'badge-blue',
  PAID: 'badge-green',
}

export default function DebitNotesPage() {
  const t = useTranslations('debit_notes')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('create')}</button>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">{t('col_type')}</th>
              <th className="text-left">{t('col_from')}</th>
              <th className="text-left">{t('col_to')}</th>
              <th className="text-right">{t('col_amount')}</th>
              <th className="text-left">{t('col_period')}</th>
              <th className="text-center">{t('col_status')}</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_DEBIT_NOTES.map((dn) => (
              <tr key={dn.id}>
                <td><span className="px-1.5 py-0.5 rounded bg-muted text-xs">{t(TYPE_KEYS[dn.type]!)}</span></td>
                <td>{dn.from}</td>
                <td>{dn.to}</td>
                <td className="text-right cell-mono">{formatCurrency(dn.amount, dn.currency)}</td>
                <td>{dn.period}</td>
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
