'use client'

import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { ErpDataTable, type ErpColumnDef, type BulkAction } from '@solto/ui'
import { MOCK_SALES_ORDERS } from '@/lib/mock-data'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'

type Order = (typeof MOCK_SALES_ORDERS)[number]

export default function PIPage() {
  const t = useTranslations('pi')
  const tCommon = useTranslations('common')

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
      header: t('col_sp'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_sp') },
    },
    {
      id: 'po_number',
      accessorKey: 'po_number',
      header: t('col_po'),
      cell: ({ getValue }) => <span className="text-xs font-mono">{String(getValue())}</span>,
      meta: { label: t('col_po') },
    },
    {
      id: 'item_name',
      accessorKey: 'item_name',
      header: t('col_item'),
      meta: { label: t('col_item') },
    },
    {
      id: 'color',
      accessorKey: 'color',
      header: t('col_color'),
      meta: { label: t('col_color') },
    },
    {
      id: 'order_qty_m',
      accessorKey: 'order_qty_m',
      header: t('col_qty'),
      cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>,
      meta: { label: t('col_qty'), align: 'right' },
    },
    {
      id: 'selling_price',
      accessorKey: 'selling_price',
      header: t('col_price'),
      cell: ({ getValue }) => (
        <span className="cell-mono">{formatCurrency(Number(getValue()), 'USD')}</span>
      ),
      meta: { label: t('col_price'), align: 'right' },
    },
    {
      id: 'amount',
      header: t('col_amount'),
      cell: ({ row }) => (
        <span className="cell-mono">
          {formatCurrency((row.original.selling_price ?? 0) * row.original.order_qty_m, 'USD')}
        </span>
      ),
      meta: { label: t('col_amount'), align: 'right' },
    },
    {
      id: 'confirmed_xmill',
      accessorKey: 'confirmed_xmill',
      header: t('col_due_date'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_due_date') },
    },
    {
      id: 'days',
      header: t('col_days'),
      cell: ({ row }) => {
        const days = Math.floor((Date.now() - new Date(row.original.order_date).getTime()) / 86400000)
        const overdue = days > 3
        return overdue ? (
          <span className="text-red-600 font-medium">{t('days_unit', { n: days })} 🔴</span>
        ) : (
          <span className="text-muted-foreground">{t('days_unit', { n: days })}</span>
        )
      },
      meta: { label: t('col_days'), align: 'center' },
    },
  ]

  const bulkActions: BulkAction<Order>[] = [
    {
      label: t('create_selected', { n: 0 }).replace(/\d+/, ''),
      onClick: (rows) => {
        const uniqueSPs = new Set(rows.map((o) => o.sp_name))
        if (uniqueSPs.size > 1) alert(t('merge_warn_mixed'))
      },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_unissued')}</p>
          <p className="text-2xl font-bold text-orange-600">{piUnissued.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_issued')}</p>
          <p className="text-2xl font-bold text-green-600">{piIssued.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_overdue')}</p>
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
            <option value="all">{t('filter_all_sp', { n: piUnissued.length })}</option>
            {spList.map((sp) => (
              <option key={sp} value={sp}>
                {sp} ({piUnissued.filter((o) => o.sp_name === sp).length})
              </option>
            ))}
          </select>
        }
        searchPlaceholder={tCommon('search')}
        labels={{
          search: tCommon('search'),
          columns: tCommon('search'),
          selected: (n) => t('create_selected', { n }),
          empty: t('no_unissued'),
        }}
      />
    </div>
  )
}
