'use client'

import { useTranslations } from 'next-intl'
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { formatCurrency } from '@solto/shared'

interface DebitNote {
  id: number
  type: string
  from: string
  to: string
  amount: number
  currency: string
  period: string
  status: string
}

const MOCK_DEBIT_NOTES: DebitNote[] = [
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

  const columns: ErpColumnDef<DebitNote>[] = [
    {
      id: 'type',
      accessorKey: 'type',
      header: t('col_type'),
      cell: ({ getValue }) => (
        <span className="px-1.5 py-0.5 rounded bg-muted text-xs">{t(TYPE_KEYS[String(getValue())]!)}</span>
      ),
      meta: { label: t('col_type') },
    },
    { id: 'from', accessorKey: 'from', header: t('col_from'), meta: { label: t('col_from') } },
    { id: 'to', accessorKey: 'to', header: t('col_to'), meta: { label: t('col_to') } },
    {
      id: 'amount',
      header: t('col_amount'),
      cell: ({ row }) => (
        <span className="cell-mono">{formatCurrency(row.original.amount, row.original.currency)}</span>
      ),
      meta: { label: t('col_amount'), align: 'right' },
    },
    { id: 'period', accessorKey: 'period', header: t('col_period'), meta: { label: t('col_period') } },
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_status'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${STATUS_COLORS[String(getValue())] ?? ''}`}>{String(getValue())}</span>
      ),
      meta: { label: t('col_status'), align: 'center' },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('create')}</button>
      </div>

      <ErpDataTable
        data={MOCK_DEBIT_NOTES}
        columns={columns}
        getRowId={(d) => String(d.id)}
      />
    </div>
  )
}
