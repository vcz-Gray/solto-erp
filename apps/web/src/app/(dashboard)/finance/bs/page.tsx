'use client'

import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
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
  const t = useTranslations('bs')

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
      header: t('col_date'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_date') },
    },
    {
      id: 'invoice_id',
      accessorKey: 'invoice_id',
      header: t('col_inv_no'),
      cell: ({ getValue }) => <span className="cell-mono">{String(getValue())}</span>,
      meta: { label: t('col_inv_no') },
    },
    {
      id: 'bs_region',
      accessorKey: 'bs_region',
      header: t('col_region'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${getValue() === 'KR' ? 'badge-blue' : 'badge-green'}`}>
          {String(getValue())}
        </span>
      ),
      meta: { label: t('col_region'), align: 'center' },
    },
    {
      id: 'brand',
      accessorKey: 'brand',
      header: t('col_brand'),
      meta: { label: t('col_brand') },
    },
    {
      id: 'item_name',
      accessorKey: 'item_name',
      header: t('col_item'),
      meta: { label: t('col_item') },
    },
    {
      id: 'qty_m',
      accessorKey: 'qty_m',
      header: t('col_qty'),
      cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>,
      meta: { label: t('col_qty'), align: 'right' },
    },
    {
      id: 'factory_name',
      accessorKey: 'factory_name',
      header: t('col_fac'),
      meta: { label: t('col_fac') },
    },
    {
      id: 'buying_amount',
      header: t('col_buying'),
      cell: ({ row }) => (
        <span className="cell-mono">
          {formatCurrency(row.original.buying_amount, row.original.buying_currency)}
        </span>
      ),
      meta: { label: t('col_buying'), align: 'right' },
    },
    {
      id: 'selling_amount',
      accessorKey: 'selling_amount',
      header: t('col_selling_usd'),
      cell: ({ getValue }) => <span className="cell-mono">{formatCurrency(Number(getValue()), 'USD')}</span>,
      meta: { label: t('col_selling_usd'), align: 'right' },
    },
    {
      id: 'margin_pct',
      accessorKey: 'margin_pct',
      header: t('col_margin_pct'),
      cell: ({ getValue }) => <span className="font-medium text-green-600">{Number(getValue())}%</span>,
      meta: { label: t('col_margin_pct'), align: 'right' },
    },
    {
      id: 'approval_status',
      accessorKey: 'approval_status',
      header: t('col_approval'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${APPROVAL_COLORS[String(getValue())] ?? 'bg-gray-100'}`}>
          {String(getValue())}
        </span>
      ),
      meta: { label: t('col_approval'), align: 'center' },
    },
  ]

  const bulkActions: BulkAction<BS>[] = [
    { label: t('request_approval'), icon: CheckCircle2, onClick: () => {} },
  ]

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total_selling')}</p>
          <p className="text-2xl font-bold">{formatCurrency(totalSelling, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total_buying')}</p>
          <p className="text-2xl font-bold">{formatCurrency(totalBuying, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_margin_amt')}</p>
          <p className="text-2xl font-bold text-green-600">
            {formatCurrency(totalSelling - totalBuying, 'USD')} ({marginPct.toFixed(1)}%)
          </p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_approval_status')}</p>
          <p className="text-sm mt-1">
            {t('approval_unapproved', { n: filtered.filter((b) => b.approval_status !== 'APPROVED').length })}{' '}
            / {t('approval_approved', { n: filtered.filter((b) => b.approval_status === 'APPROVED').length })}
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
              <option value="all">{t('filter_brand')}</option>
              {['MK', 'COACH', 'KS', 'DOMESTIC'].map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <select
              value={approvalFilter}
              onChange={(e) => setApprovalFilter(e.target.value)}
              className="erp-select"
            >
              <option value="all">{t('filter_approval')}</option>
              {['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'].map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </>
        }
        labels={{
          search: t('filter_brand'),
        }}
        footerExtra={
          <p className="text-xs text-muted-foreground">{t('auto_mapping_note')}</p>
        }
      />
    </div>
  )
}
