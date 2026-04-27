'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef, type ContextMenuEntry } from '@solto/ui'
import { formatCurrency, formatDate } from '@solto/shared'
import { Download, Send } from 'lucide-react'

interface Invoice {
  id: string
  number: string
  type: string
  sp: string
  date: string
  amount: number
  currency: string
  due_date: string
  status: string
  entity: string
}

const MOCK_INVOICES: Invoice[] = [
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
  const t = useT('invoice')

  const columns: ErpColumnDef<Invoice>[] = [
    {
      id: 'number',
      accessorKey: 'number',
      header: t('col_inv', 'INV #'),
      cell: ({ getValue }) => <span className="font-mono text-xs font-medium">{String(getValue())}</span>,
      meta: { label: t('col_inv', 'INV #') },
    },
    {
      id: 'type',
      accessorKey: 'type',
      header: t('col_type', 'Type'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${TYPE_COLORS[String(getValue())] ?? ''}`}>{String(getValue())}</span>
      ),
      meta: { label: t('col_type', 'Type'), align: 'center' },
    },
    {
      id: 'sp',
      accessorKey: 'sp',
      header: t('col_partner', 'Partner'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_partner', 'Partner') },
    },
    {
      id: 'entity',
      accessorKey: 'entity',
      header: t('col_entity', 'Issuing entity'),
      cell: ({ getValue }) => <span className="text-xs text-muted-foreground">{String(getValue())}</span>,
      meta: { label: t('col_entity', 'Issuing entity') },
    },
    {
      id: 'date',
      accessorKey: 'date',
      header: t('col_date', 'Issued'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_date', 'Issued') },
    },
    {
      id: 'amount',
      header: t('col_amount', 'Amount'),
      cell: ({ row }) => (
        <span className="cell-mono">{formatCurrency(row.original.amount, row.original.currency)}</span>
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
      id: 'status',
      accessorKey: 'status',
      header: t('col_status', 'Status'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${STATUS_COLORS[String(getValue())] ?? ''}`}>{String(getValue())}</span>
      ),
      meta: { label: t('col_status', 'Status'), align: 'center' },
    },
  ]

  const contextMenu: ContextMenuEntry<Invoice>[] = [
    { label: t('action_pdf', 'PDF'), icon: Download, onClick: () => {} },
    { label: t('action_send', 'Send'), icon: Send, onClick: () => {}, enabled: (rows) => rows.every((r) => r.status === 'ISSUED') },
  ]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'Invoices')}</h1>
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('create', '+ Create invoice')}</button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {(['K', 'V', 'G', 'ZERO'] as const).map((type) => (
          <div key={type} className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">
              {t(TYPE_KEYS[type]!)} {t('code_suffix', '({type} code)', { type: type === 'ZERO' ? '0' : type })}
            </p>
            <p className="text-2xl font-bold">{MOCK_INVOICES.filter((i) => i.type === type).length}</p>
          </div>
        ))}
      </div>

      <ErpDataTable
        data={MOCK_INVOICES}
        columns={columns}
        getRowId={(i) => i.id}
        contextMenu={contextMenu}
      />
    </div>
  )
}
