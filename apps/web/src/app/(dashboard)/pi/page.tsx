'use client'

import { useState, useMemo } from 'react'
import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef, type BulkAction } from '@solto/ui'
import { MOCK_SALES_ORDERS } from '@/lib/mock-data'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'

type Order = (typeof MOCK_SALES_ORDERS)[number]

export default function PIPage() {
  const t = useT('pi')
  const tCommon = useT('common')

  const [selectedSP, setSelectedSP] = useState<string>('all')

  const piUnissued = useMemo(
    () => MOCK_SALES_ORDERS.filter((o) => !o.pi_issued && o.status !== 'CANCELLED'),
    [],
  )
  const piIssued = useMemo(() => MOCK_SALES_ORDERS.filter((o) => o.pi_issued), [])
  const spList = useMemo(() => [...new Set(piUnissued.map((o) => o.sp_name))], [piUnissued])
  const filtered = useMemo(
    () => (selectedSP === 'all' ? piUnissued : piUnissued.filter((o) => o.sp_name === selectedSP)),
    [piUnissued, selectedSP],
  )

  const overdueCount = piUnissued.filter((o) => {
    const days = (Date.now() - new Date(o.order_date).getTime()) / 86400000
    return days > 3
  }).length

  const columns: ErpColumnDef<Order>[] = [
    {
      id: 'sp_name',
      accessorKey: 'sp_name',
      header: t('col_sp', 'SP'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_sp', 'SP') },
    },
    {
      id: 'po_number',
      accessorKey: 'po_number',
      header: t('col_po', 'PO #'),
      cell: ({ getValue }) => <span className="text-xs font-mono">{String(getValue())}</span>,
      meta: { label: t('col_po', 'PO #') },
    },
    {
      id: 'item_name',
      accessorKey: 'item_name',
      header: t('col_item', 'Item'),
      meta: { label: t('col_item', 'Item') },
    },
    {
      id: 'color',
      accessorKey: 'color',
      header: t('col_color', 'Color'),
      meta: { label: t('col_color', 'Color') },
    },
    {
      id: 'order_qty_m',
      accessorKey: 'order_qty_m',
      header: t('col_qty', 'Qty (m)'),
      cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>,
      meta: { label: t('col_qty', 'Qty (m)'), align: 'right' },
    },
    {
      id: 'selling_price',
      accessorKey: 'selling_price',
      header: t('col_price', 'Unit price'),
      cell: ({ getValue }) => (
        <span className="cell-mono">{formatCurrency(Number(getValue()), 'USD')}</span>
      ),
      meta: { label: t('col_price', 'Unit price'), align: 'right' },
    },
    {
      id: 'amount',
      header: t('col_amount', 'Amount'),
      cell: ({ row }) => (
        <span className="cell-mono">
          {formatCurrency((row.original.selling_price ?? 0) * row.original.order_qty_m, 'USD')}
        </span>
      ),
      meta: { label: t('col_amount', 'Amount'), align: 'right' },
    },
    {
      id: 'confirmed_xmill',
      accessorKey: 'confirmed_xmill',
      header: t('col_due_date', 'Due'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_due_date', 'Due') },
    },
    {
      id: 'days',
      header: t('col_days', 'Days'),
      cell: ({ row }) => {
        const days = Math.floor((Date.now() - new Date(row.original.order_date).getTime()) / 86400000)
        const overdue = days > 3
        return overdue ? (
          <span className="text-red-600 font-medium">{t('days_unit', '{n}d', { n: days })} 🔴</span>
        ) : (
          <span className="text-muted-foreground">{t('days_unit', '{n}d', { n: days })}</span>
        )
      },
      meta: { label: t('col_days', 'Days'), align: 'center' },
    },
  ]

  const bulkActions: BulkAction<Order>[] = [
    {
      label: t('create_selected', 'Create PI ({n})', { n: 0 }).replace(/\d+/, ''),
      onClick: (rows) => {
        const uniqueSPs = new Set(rows.map((o) => o.sp_name))
        if (uniqueSPs.size > 1) alert(t('merge_warn_mixed', '⚠ Mixed SP — separate PI per SP'))
      },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title', 'PI Management')}</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_unissued', 'Unissued')}</p>
          <p className="text-2xl font-bold text-orange-600">{piUnissued.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_issued', 'Issued')}</p>
          <p className="text-2xl font-bold text-green-600">{piIssued.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_overdue', 'Overdue (>3d)')}</p>
          <p className="text-2xl font-bold text-red-600">{overdueCount}</p>
        </div>
      </div>

      <ErpDataTable
        data={filtered}
        columns={columns}
        getRowId={(o) => o.order_id}
        getRowClassName={(o) => {
          const days = (Date.now() - new Date(o.order_date).getTime()) / 86400000
          return days > 3 ? 'bg-red-50' : ''
        }}
        enableRowSelection
        bulkActions={bulkActions}
        headerActions={
          <select
            value={selectedSP}
            onChange={(e) => setSelectedSP(e.target.value)}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            <option value="all">{t('filter_all_sp', 'All ({n})', { n: piUnissued.length })}</option>
            {spList.map((sp) => (
              <option key={sp} value={sp}>
                {sp} ({piUnissued.filter((o) => o.sp_name === sp).length})
              </option>
            ))}
          </select>
        }
        searchPlaceholder={tCommon('search', 'Search')}
        labels={{
          search: tCommon('search', 'Search'),
          columns: tCommon('search', 'Search'),
          selected: (n) => t('create_selected', 'Create PI ({n})', { n }),
          empty: t('no_unissued', 'No unissued PI.'),
        }}
      />
    </div>
  )
}
