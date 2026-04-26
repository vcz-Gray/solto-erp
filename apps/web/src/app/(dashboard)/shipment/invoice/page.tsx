'use client'

import { useTranslations } from 'next-intl'
import { formatCurrency, formatDate } from '@solto/shared'

const MOCK_INVOICES = [
  { id: 'INV-001', number: 'ST-26-K0108', type: 'K', sp: 'DLUXE BATAAN', date: '2026-03-10', amount: 5100, currency: 'USD', due_date: '2026-05-09', status: 'SENT', entity: 'SOLTO INDUSTRIES' },
  { id: 'INV-002', number: 'ST-26-V0170', type: 'V', sp: '시몬느', date: '2026-01-19', amount: 153, currency: 'USD', due_date: '2026-04-19', status: 'PAID', entity: 'SOLTO (ON BEHALF OF)' },
  { id: 'INV-003', number: 'ST-26-K0095', type: 'K', sp: 'JS CORPORATION', date: '2026-04-10', amount: 4080, currency: 'USD', due_date: '2026-06-09', status: 'ISSUED', entity: 'SOLTO INDUSTRIES' },
  { id: 'INV-004', number: 'ST-26-G0023', type: 'G', sp: '풍국', date: '2026-04-25', amount: 45300000, currency: 'KRW', due_date: '2026-06-24', status: 'DRAFT', entity: '솔토인더스트리스' },
  { id: 'INV-005', number: 'ST-26-V0045', type: 'V', sp: 'SUPERL(CAMBODIA)', date: '2026-02-20', amount: 875, currency: 'USD', due_date: '2026-05-21', status: 'PAID', entity: 'SOLTO (ON BEHALF OF)' },
]

const TYPE_KEYS: Record<string, string> = { K: 'type_k', V: 'type_v', G: 'type_g', ZERO: 'type_zero' }
const TYPE_COLORS: Record<string, string> = { K: 'badge-blue', V: 'badge-green', G: 'badge-orange', ZERO: 'badge-gray' }
const STATUS_COLORS: Record<string, string> = { DRAFT: 'badge-gray', ISSUED: 'badge-blue', SENT: 'badge-yellow', PAID: 'badge-green', OVERDUE: 'badge-red' }

export default function InvoicePage() {
  const t = useTranslations('invoice')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('create')}</button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {['K', 'V', 'G', 'ZERO'].map((type) => (
          <div key={type} className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">{t(TYPE_KEYS[type]!)} {t('code_suffix', { type: type === 'ZERO' ? '0' : type })}</p>
            <p className="text-2xl font-bold">{MOCK_INVOICES.filter((i) => i.type === type).length}</p>
          </div>
        ))}
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">{t('col_inv')}</th>
              <th className="text-center">{t('col_type')}</th>
              <th className="text-left">{t('col_partner')}</th>
              <th className="text-left">{t('col_entity')}</th>
              <th className="text-left">{t('col_date')}</th>
              <th className="text-right">{t('col_amount')}</th>
              <th className="text-left">{t('col_due')}</th>
              <th className="text-center">{t('col_status')}</th>
              <th className="text-center">{t('col_action')}</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_INVOICES.map((inv) => (
              <tr key={inv.id}>
                <td className="p-2 font-mono text-xs font-medium">{inv.number}</td>
                <td className="text-center">
                  <span className={`badge-status ${TYPE_COLORS[inv.type] ?? ''}`}>{inv.type}</span>
                </td>
                <td className="font-medium">{inv.sp}</td>
                <td className="p-2 text-xs text-muted-foreground">{inv.entity}</td>
                <td className="text-xs">{formatDate(inv.date)}</td>
                <td className="text-right cell-mono">{formatCurrency(inv.amount, inv.currency)}</td>
                <td className="text-xs">{formatDate(inv.due_date)}</td>
                <td className="text-center">
                  <span className={`badge-status ${STATUS_COLORS[inv.status] ?? ''}`}>{inv.status}</span>
                </td>
                <td className="p-2 text-center space-x-2">
                  <button className="text-xs text-primary hover:underline">{t('action_pdf')}</button>
                  {inv.status === 'ISSUED' && <button className="text-xs text-primary hover:underline">{t('action_send')}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
