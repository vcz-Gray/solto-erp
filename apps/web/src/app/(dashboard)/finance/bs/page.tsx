'use client'

import { useState, useMemo } from 'react'
import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef, type BulkAction } from '@solto/ui'
import { MOCK_BS } from '@/lib/mock-data'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'
import { CheckCircle2 } from 'lucide-react'

type BS = (typeof MOCK_BS)[number]

const APPROVAL_COLORS: Record<string, string> = {
  DRAFT: 'badge-gray',
  SUBMITTED: 'badge-yellow',
  APPROVED: 'badge-green',
  REJECTED: 'badge-red',
}

export default function BSPage() {
  const t = useT('bs')

  const [brandFilter, setBrandFilter] = useState('all')
  const [approvalFilter, setApprovalFilter] = useState('all')

  const filtered = useMemo(
    () =>
      MOCK_BS.filter((bs) => {
        if (brandFilter !== 'all' && bs.brand !== brandFilter) return false
        if (approvalFilter !== 'all' && bs.approval_status !== approvalFilter) return false
        return true
      }),
    [brandFilter, approvalFilter],
  )

  const totalSelling = filtered.reduce((s, b) => s + b.selling_amount, 0)
  const totalBuying = filtered.reduce(
    (s, b) => s + (b.buying_currency === 'KRW' ? b.buying_amount / 1332 : b.buying_amount),
    0,
  )
  const marginPct = totalSelling > 0 ? ((totalSelling - totalBuying) / totalSelling) * 100 : 0

  const columns: ErpColumnDef<BS>[] = [
    {
      id: 'etd',
      accessorKey: 'etd',
      header: t('col_date', 'DATE'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_date', 'DATE') },
    },
    {
      id: 'invoice_id',
      accessorKey: 'invoice_id',
      header: t('col_inv_no', 'INV NO.'),
      cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>,
      meta: { label: t('col_inv_no', 'INV NO.') },
    },
    {
      id: 'bs_region',
      accessorKey: 'bs_region',
      header: t('col_region', 'Region'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${getValue() === 'KR' ? 'badge-blue' : 'badge-green'}`}>
          {String(getValue())}
        </span>
      ),
      meta: { label: t('col_region', 'Region'), align: 'center' },
    },
    {
      id: 'brand',
      accessorKey: 'brand',
      header: t('col_brand', 'Brand'),
      meta: { label: t('col_brand', 'Brand') },
    },
    {
      id: 'item_name',
      accessorKey: 'item_name',
      header: t('col_item', 'Item'),
      meta: { label: t('col_item', 'Item') },
    },
    {
      id: 'qty_m',
      accessorKey: 'qty_m',
      header: t('col_qty', 'Q\'TY'),
      cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>,
      meta: { label: t('col_qty', 'Q\'TY'), align: 'right' },
    },
    {
      id: 'factory_name',
      accessorKey: 'factory_name',
      header: t('col_fac', 'FAC.'),
      meta: { label: t('col_fac', 'FAC.') },
    },
    {
      id: 'buying_amount',
      header: t('col_buying', 'Buying'),
      cell: ({ row }) => (
        <span className="cell-mono">
          {formatCurrency(row.original.buying_amount, row.original.buying_currency)}
        </span>
      ),
      meta: { label: t('col_buying', 'Buying'), align: 'right' },
    },
    {
      id: 'selling_amount',
      accessorKey: 'selling_amount',
      header: t('col_selling_usd', 'Selling ($)'),
      cell: ({ getValue }) => <span className="cell-mono">{formatCurrency(Number(getValue()), 'USD')}</span>,
      meta: { label: t('col_selling_usd', 'Selling ($)'), align: 'right' },
    },
    {
      id: 'margin_pct',
      accessorKey: 'margin_pct',
      header: t('col_margin_pct', 'Margin %'),
      cell: ({ getValue }) => <span className="font-medium text-green-600">{Number(getValue())}%</span>,
      meta: { label: t('col_margin_pct', 'Margin %'), align: 'right' },
    },
    {
      id: 'approval_status',
      accessorKey: 'approval_status',
      header: t('col_approval', 'Approval'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${APPROVAL_COLORS[String(getValue())] ?? 'bg-gray-100'}`}>
          {String(getValue())}
        </span>
      ),
      meta: { label: t('col_approval', 'Approval'), align: 'center' },
    },
  ]

  const bulkActions: BulkAction<BS>[] = [
    { label: t('request_approval', 'Request CEO approval'), icon: CheckCircle2, onClick: () => {} },
  ]

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title', 'B&S (Buying & Selling)')}</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total_selling', 'Total selling (USD)')}</p>
          <p className="text-2xl font-bold">{formatCurrency(totalSelling, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total_buying', 'Total buying (USD eq.)')}</p>
          <p className="text-2xl font-bold">{formatCurrency(totalBuying, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_margin_amt', 'Margin')}</p>
          <p className="text-2xl font-bold text-green-600">
            {formatCurrency(totalSelling - totalBuying, 'USD')} ({marginPct.toFixed(1)}%)
          </p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_approval_status', 'Approval status')}</p>
          <p className="text-sm mt-1">
            {t('approval_unapproved', 'Unapproved: {n}', { n: filtered.filter((b) => b.approval_status !== 'APPROVED').length })}{' '}
            / {t('approval_approved', 'Approved: {n}', { n: filtered.filter((b) => b.approval_status === 'APPROVED').length })}
          </p>
        </div>
      </div>

      <ErpDataTable
        data={filtered}
        columns={columns}
        getRowId={(b) => String(b.bs_id)}
        enableRowSelection
        bulkActions={bulkActions}
        headerActions={
          <>
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="erp-select"
            >
              <option value="all">{t('filter_brand', 'Brand')}</option>
              {['MK', 'COACH', 'KS', 'DOMESTIC'].map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <select
              value={approvalFilter}
              onChange={(e) => setApprovalFilter(e.target.value)}
              className="erp-select"
            >
              <option value="all">{t('filter_approval', 'Approval')}</option>
              {['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'].map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </>
        }
        labels={{
          search: t('filter_brand', 'Brand'),
        }}
        footerExtra={
          <p className="text-xs text-muted-foreground">{t('auto_mapping_note', 'B&S auto mapping (SHP-003): DATE=actual_ship_date | INV=invoice_number | ITEM=common_name | QTY=shipment_qty | FAC=factory_code | Buying=buying_price | SP=sp_name | Selling=selling_price')}</p>
        }
      />
    </div>
  )
}
