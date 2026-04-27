'use client'

import { useState, useMemo } from 'react'
import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { MOCK_PRICE_LIST } from '@/lib/mock-data'
import { formatCurrency } from '@solto/shared'

type Price = (typeof MOCK_PRICE_LIST)[number]

const SOURCE_BADGE: Record<string, string> = {
  NEW: 'badge-blue',
  ML: 'badge-cyan',
  CARRY_OVER: 'badge-purple',
  SURCHARGE: 'badge-orange',
}
const SOURCE_KEY: Record<string, string> = {
  NEW: 'source_new',
  ML: 'source_ml',
  CARRY_OVER: 'source_carry_over',
  SURCHARGE: 'source_surcharge',
}

export default function MasterPricesPage() {
  const t = useT('master_prices')

  const [statusFilter, setStatusFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')

  const filtered = useMemo(
    () =>
      MOCK_PRICE_LIST.filter((p) => {
        if (statusFilter !== 'all' && p.status !== statusFilter) return false
        if (sourceFilter !== 'all' && (p.price_source ?? 'NEW') !== sourceFilter) return false
        return true
      }),
    [statusFilter, sourceFilter],
  )

  const activePrices = MOCK_PRICE_LIST.filter((p) => p.status === 'ACTIVE')
  const avgMarginPct =
    activePrices.length > 0
      ? activePrices.reduce(
          (sum, p) => sum + ((p.selling_price - p.buying_price) / p.selling_price) * 100,
          0,
        ) / activePrices.length
      : 0

  const columns: ErpColumnDef<Price>[] = [
    {
      id: 'item_name',
      accessorKey: 'item_name',
      header: t('col_item', 'Item'),
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.item_name}</p>
          <p className="text-xs text-muted-foreground font-mono">{row.original.item_id}</p>
        </div>
      ),
      meta: { label: t('col_item', 'Item') },
    },
    { id: 'sp_name', accessorKey: 'sp_name', header: t('col_sp', 'SP'), meta: { label: t('col_sp', 'SP') } },
    {
      id: 'brand',
      accessorKey: 'brand',
      header: t('col_brand', 'Brand'),
      cell: ({ getValue }) => <span className="badge-status bg-muted">{String(getValue())}</span>,
      meta: { label: t('col_brand', 'Brand'), align: 'center' },
    },
    {
      id: 'price_source',
      accessorKey: 'price_source',
      header: t('col_source', 'Source'),
      cell: ({ getValue }) => {
        const k = (getValue() as string) ?? 'NEW'
        return (
          <span className={`badge-status ${SOURCE_BADGE[k]}`}>{t(SOURCE_KEY[k]!)}</span>
        )
      },
      meta: { label: t('col_source', 'Source'), align: 'center' },
    },
    {
      id: 'qty_range',
      header: t('col_qty_range', 'Qty range'),
      cell: ({ row }) => {
        const p = row.original
        if (p.min_qty_m == null && p.max_qty_m == null) return <span className="text-xs text-muted-foreground">{t('qty_all', 'All')}</span>
        return (
          <span className="text-xs cell-mono text-muted-foreground">
            {p.min_qty_m ?? 0}~{p.max_qty_m ?? '∞'}m
          </span>
        )
      },
      meta: { label: t('col_qty_range', 'Qty range'), align: 'center' },
    },
    {
      id: 'selling_price',
      accessorKey: 'selling_price',
      header: t('col_selling', 'Selling'),
      cell: ({ getValue }) => <span className="cell-mono">{formatCurrency(Number(getValue()), 'USD')}</span>,
      meta: { label: t('col_selling', 'Selling'), align: 'right', editable: true, editType: 'number' },
    },
    {
      id: 'buying_price',
      accessorKey: 'buying_price',
      header: t('col_buying', 'Buying'),
      cell: ({ getValue }) => <span className="cell-mono">{formatCurrency(Number(getValue()), 'USD')}</span>,
      meta: { label: t('col_buying', 'Buying'), align: 'right', editable: true, editType: 'number' },
    },
    {
      id: 'margin',
      header: t('col_margin', 'Margin'),
      cell: ({ row }) => (
        <span className="font-mono text-green-600">
          {formatCurrency(row.original.selling_price - row.original.buying_price, 'USD')}
        </span>
      ),
      meta: { label: t('col_margin', 'Margin'), align: 'right' },
    },
    {
      id: 'margin_pct',
      header: t('col_margin_pct', 'Margin %'),
      cell: ({ row }) => {
        const pct =
          ((row.original.selling_price - row.original.buying_price) / row.original.selling_price) *
          100
        return <span className="font-medium text-green-600">{pct.toFixed(1)}%</span>
      },
      meta: { label: t('col_margin_pct', 'Margin %'), align: 'right' },
    },
    {
      id: 'effective',
      header: t('col_effective', 'Effective'),
      cell: ({ row }) => (
        <span className="text-xs">
          <span className="font-mono">{row.original.effective_from}</span>
          <span className="text-muted-foreground"> ~ </span>
          <span className="font-mono">{row.original.effective_to ?? t('current', 'current')}</span>
        </span>
      ),
      meta: { label: t('col_effective', 'Effective'), align: 'center' },
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_status', 'Status'),
      cell: ({ getValue }) => (
        <span
          className={`badge-status ${
            getValue() === 'ACTIVE' ? 'badge-green' : 'bg-gray-100 text-gray-500'
          }`}
        >
          {getValue() === 'ACTIVE' ? t('status_active', 'Active') : t('status_expired', 'Expired')}
        </span>
      ),
      meta: { label: t('col_status', 'Status'), align: 'center' },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'Price Management')}</h1>
        <div className="flex gap-2">
          <button className="erp-btn-primary">{t('register', '+ Register price')}</button>
          <button className="erp-btn-secondary">{t('export_excel', 'Export Excel')}</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total', 'Total prices')}</p>
          <p className="text-2xl font-bold">{MOCK_PRICE_LIST.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_active', 'Active prices')}</p>
          <p className="text-2xl font-bold text-green-600">{activePrices.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_expired', 'Expired prices')}</p>
          <p className="text-2xl font-bold text-gray-400">
            {MOCK_PRICE_LIST.filter((p) => p.status === 'EXPIRED').length}
          </p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_avg_margin', 'Avg. margin')}</p>
          <p className="text-2xl font-bold text-green-600">{avgMarginPct.toFixed(1)}%</p>
        </div>
      </div>

      <ErpDataTable
        data={filtered}
        columns={columns}
        getRowId={(p, i) => `${p.item_id}-${p.sp_id}-${i}`}
        enableKeyboardNav
        enableCellCopy
        enableExcelExport
        excelFilename="prices"
        onCellEdit={async (row, columnKey, newValue) => {
          // TODO: DB 연결 시 실제 update API 호출
          console.log('Cell edit (mock):', { row, columnKey, newValue })
        }}
        headerActions={
          <>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="erp-select">
              <option value="all">{t('filter_status', 'Status')}</option>
              <option value="ACTIVE">{t('status_active', 'Active')}</option>
              <option value="EXPIRED">{t('status_expired', 'Expired')}</option>
            </select>
            <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="erp-select">
              <option value="all">{t('filter_source', 'Price source')}</option>
              {Object.keys(SOURCE_KEY).map((s) => (
                <option key={s} value={s}>{t(SOURCE_KEY[s]!)}</option>
              ))}
            </select>
          </>
        }
        searchPlaceholder={t('search_placeholder', 'Search by item/SP...')}
        footerExtra={<p className="text-xs text-muted-foreground">{t('footer_note', '※ Margin % = (Selling - Buying) / Selling × 100. CEO/Accounting only (D03 §5).')}</p>}
      />
    </div>
  )
}
