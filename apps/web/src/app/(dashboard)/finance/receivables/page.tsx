'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { MOCK_RECEIVABLES } from '@/lib/mock-data'
import { formatCurrency, formatDate } from '@solto/shared'

type Receivable = (typeof MOCK_RECEIVABLES)[number]

export default function ReceivablesPage() {
  const t = useT('fin_receivables')
  const tCommon = useT('common')

  const total = MOCK_RECEIVABLES.reduce((s, r) => s + r.amount, 0)
  const overdue = MOCK_RECEIVABLES.filter((r) => r.status === 'OVERDUE')
  const paid = MOCK_RECEIVABLES.filter((r) => r.status === 'PAID')

  const columns: ErpColumnDef<Receivable>[] = [
    {
      id: 'invoice_number',
      accessorKey: 'invoice_number',
      header: t('col_inv', 'INV #'),
      cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>,
      meta: { label: t('col_inv', 'INV #') },
    },
    {
      id: 'sp_name',
      accessorKey: 'sp_name',
      header: t('col_partner', 'Partner'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_partner', 'Partner') },
    },
    {
      id: 'amount',
      accessorKey: 'amount',
      header: t('col_amount', 'Amount'),
      cell: ({ row }) => (
        <span className="cell-mono">
          {formatCurrency(row.original.amount, row.original.currency)}
        </span>
      ),
      meta: { label: t('col_amount', 'Amount'), align: 'right' },
    },
    {
      id: 'due_date',
      accessorKey: 'due_date',
      header: t('col_due', 'Due'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_due', 'Due') },
    },
    {
      id: 'paid_amount',
      accessorKey: 'paid_amount',
      header: t('col_paid', 'Paid'),
      cell: ({ row }) => (
        <span className="cell-mono">
          {formatCurrency(row.original.paid_amount, row.original.currency)}
        </span>
      ),
      meta: { label: t('col_paid', 'Paid'), align: 'right' },
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_status', 'Status'),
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
      meta: { label: t('col_status', 'Status'), align: 'center' },
    },
    {
      id: 'days_overdue',
      accessorKey: 'days_overdue',
      header: t('col_days', 'Days'),
      cell: ({ getValue }) => {
        const n = Number(getValue())
        if (n <= 0) return <span className="text-muted-foreground">-</span>
        return <span className="text-red-600 font-medium">{t('days_unit', '{n}d', { n })}</span>
      },
      meta: { label: t('col_days', 'Days'), align: 'right' },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title', 'Receivables')}</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total', 'Total outstanding')}</p>
          <p className="text-2xl font-bold">{formatCurrency(total, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_normal', 'Normal')}</p>
          <p className="text-2xl font-bold text-green-600">
            {MOCK_RECEIVABLES.filter((r) => r.status === 'OPEN').length}
          </p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_overdue_60', 'Overdue (>60d)')}</p>
          <p className="text-2xl font-bold text-red-600">{overdue.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_paid', 'Paid')}</p>
          <p className="text-2xl font-bold">{paid.length}</p>
        </div>
      </div>

      <ErpDataTable
        data={MOCK_RECEIVABLES}
        columns={columns}
        getRowId={(r) => String(r.receivable_id)}
        getRowClassName={(r) => (r.status === 'OVERDUE' ? 'bg-red-50' : '')}
        searchPlaceholder={tCommon('search', 'Search')}
        labels={{
          search: tCommon('search', 'Search'),
          rowCount: (n) => `${n}`,
          empty: tCommon('no_data', 'No data'),
        }}
      />
    </div>
  )
}
