'use client'

import { useTranslations } from 'next-intl'
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { MOCK_RECEIVABLES } from '@/lib/mock-data'
import { formatCurrency, formatDate } from '@solto/shared'

type Receivable = (typeof MOCK_RECEIVABLES)[number]

export default function ReceivablesPage() {
  const t = useTranslations('fin_receivables')
  const tCommon = useTranslations('common')

  const total = MOCK_RECEIVABLES.reduce((s, r) => s + r.amount, 0)
  const overdue = MOCK_RECEIVABLES.filter((r) => r.status === 'OVERDUE')
  const paid = MOCK_RECEIVABLES.filter((r) => r.status === 'PAID')

  const columns: ErpColumnDef<Receivable>[] = [
    {
      id: 'invoice_number',
      accessorKey: 'invoice_number',
      header: t('col_inv'),
      cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>,
      meta: { label: t('col_inv') },
    },
    {
      id: 'sp_name',
      accessorKey: 'sp_name',
      header: t('col_partner'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_partner') },
    },
    {
      id: 'amount',
      accessorKey: 'amount',
      header: t('col_amount'),
      cell: ({ row }) => (
        <span className="cell-mono">
          {formatCurrency(row.original.amount, row.original.currency)}
        </span>
      ),
      meta: { label: t('col_amount'), align: 'right' },
    },
    {
      id: 'due_date',
      accessorKey: 'due_date',
      header: t('col_due'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_due') },
    },
    {
      id: 'paid_amount',
      accessorKey: 'paid_amount',
      header: t('col_paid'),
      cell: ({ row }) => (
        <span className="cell-mono">
          {formatCurrency(row.original.paid_amount, row.original.currency)}
        </span>
      ),
      meta: { label: t('col_paid'), align: 'right' },
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_status'),
      cell: ({ getValue }) => {
        const s = String(getValue())
        return (
          <span
            className={`badge-status ${
              s === 'PAID' ? 'badge-green' : s === 'OVERDUE' ? 'badge-red' : 'badge-blue'
            }`}
          >
            {s}
          </span>
        )
      },
      meta: { label: t('col_status'), align: 'center' },
    },
    {
      id: 'days_overdue',
      accessorKey: 'days_overdue',
      header: t('col_days'),
      cell: ({ getValue }) => {
        const n = Number(getValue())
        if (n <= 0) return <span className="text-muted-foreground">-</span>
        return <span className="text-red-600 font-medium">{t('days_unit', { n })}</span>
      },
      meta: { label: t('col_days'), align: 'right' },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total')}</p>
          <p className="text-2xl font-bold">{formatCurrency(total, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_normal')}</p>
          <p className="text-2xl font-bold text-green-600">
            {MOCK_RECEIVABLES.filter((r) => r.status === 'OPEN').length}
          </p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_overdue_60')}</p>
          <p className="text-2xl font-bold text-red-600">{overdue.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_paid')}</p>
          <p className="text-2xl font-bold">{paid.length}</p>
        </div>
      </div>

      <ErpDataTable
        data={MOCK_RECEIVABLES}
        columns={columns}
        getRowId={(r) => String(r.receivable_id)}
        getRowClassName={(r) => (r.status === 'OVERDUE' ? 'bg-red-50' : '')}
        searchPlaceholder={tCommon('search')}
        labels={{
          search: tCommon('search'),
          rowCount: (n) => `${n}`,
          empty: tCommon('no_data'),
        }}
      />
    </div>
  )
}
