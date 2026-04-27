'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { formatNumber, formatDate } from '@solto/shared'

interface BackingItem {
  id: number
  item: string
  supplier: string
  stock: number
  producing: number
  est_after: number
  next_lot: number
  next_date: string
}

const MOCK_BACKING: BackingItem[] = [
  { id: 1, item: 'Grey (XS7803)', supplier: 'ABC Co.', stock: 500, producing: 200, est_after: 300, next_lot: 800, next_date: '2026-04-25' },
  { id: 2, item: 'Felt NW-001', supplier: 'DEF Ltd.', stock: 80, producing: 0, est_after: 80, next_lot: 500, next_date: '2026-04-30' },
  { id: 3, item: 'Canvas CV-002', supplier: 'GHI Corp.', stock: 150, producing: 100, est_after: 50, next_lot: 300, next_date: '2026-05-05' },
  { id: 4, item: 'Non-woven NW-003', supplier: 'JKL Inc.', stock: 320, producing: 50, est_after: 270, next_lot: 400, next_date: '2026-05-10' },
]

const LOW_THRESHOLD = 100

export default function BackingPage() {
  const t = useT('backing')

  const lowStock = MOCK_BACKING.filter((b) => b.est_after < LOW_THRESHOLD)

  const columns: ErpColumnDef<BackingItem>[] = [
    {
      id: 'item',
      accessorKey: 'item',
      header: t('col_item', 'Backing item'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_item', 'Backing item') },
    },
    { id: 'supplier', accessorKey: 'supplier', header: t('col_supplier', 'Supplier'), meta: { label: t('col_supplier', 'Supplier') } },
    { id: 'stock', accessorKey: 'stock', header: t('col_stock', 'Current stock (m)'), cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>, meta: { label: t('col_stock', 'Current stock (m)'), align: 'right' } },
    {
      id: 'producing',
      accessorKey: 'producing',
      header: t('col_producing', 'Producing (m)'),
      cell: ({ getValue }) => {
        const v = Number(getValue())
        return v > 0 ? <span className="cell-mono">{formatNumber(v)}</span> : <span className="text-muted-foreground">-</span>
      },
      meta: { label: t('col_producing', 'Producing (m)'), align: 'right' },
    },
    {
      id: 'est_after',
      accessorKey: 'est_after',
      header: t('col_est_after', 'Est. remaining (m)'),
      cell: ({ getValue }) => {
        const v = Number(getValue())
        const isLow = v < LOW_THRESHOLD
        return (
          <span className={`font-mono ${isLow ? 'text-red-600 font-bold' : ''}`}>
            {formatNumber(v)} {isLow && '⚠️'}
          </span>
        )
      },
      meta: { label: t('col_est_after', 'Est. remaining (m)'), align: 'right' },
    },
    { id: 'next_lot', accessorKey: 'next_lot', header: t('col_next_lot', 'Next LOT (m)'), cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>, meta: { label: t('col_next_lot', 'Next LOT (m)'), align: 'right' } },
    { id: 'next_date', accessorKey: 'next_date', header: t('col_next_date', 'Inbound date'), cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>, meta: { label: t('col_next_date', 'Inbound date') } },
    {
      id: 'status',
      header: t('col_status', 'Status'),
      cell: ({ row }) => {
        const isLow = row.original.est_after < LOW_THRESHOLD
        return isLow ? (
          <span className="badge-status badge-red">{t('status_low', 'Order needed')}</span>
        ) : (
          <span className="badge-status badge-green">{t('status_normal', 'Normal')}</span>
        )
      },
      meta: { label: t('col_status', 'Status'), align: 'center' },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title', 'Backing Stock (FULIN)')}</h1>
      <p className="text-sm text-muted-foreground">{t('subtitle', 'FULIN backing material — chain: FULIN → Selena (VN) → James (KR)')}</p>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total', 'Total Backing items')}</p>
          <p className="text-2xl font-bold">{MOCK_BACKING.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_low', 'Low-stock warnings')}</p>
          <p className="text-2xl font-bold text-red-600">{lowStock.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_producing', 'In production')}</p>
          <p className="text-2xl font-bold">{MOCK_BACKING.filter((b) => b.producing > 0).length}</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('update_stock', 'Update stock')}</button>
        <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('request_order', 'Request order')}</button>
        <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('report_to_kr', 'Report to James')}</button>
      </div>

      <ErpDataTable
        data={MOCK_BACKING}
        columns={columns}
        getRowId={(b) => String(b.id)}
        getRowClassName={(b) => (b.est_after < LOW_THRESHOLD ? 'bg-red-50' : '')}
      />
    </div>
  )
}
