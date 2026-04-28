'use client'

/**
 * PI 관리 — D09 Screen 04 메인 (목록 + KPI + 두 탭)
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ErpDataTable, type ErpColumnDef, PageHeader, KpiCard, ErpTabs, Button } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { formatCurrency, formatDateTime } from '@solto/shared'
import { getUnissuedOrders, getIssuedPis } from '@/actions/invoices'
import { AlertTriangle } from 'lucide-react'

export default function PiPage() {
  const t = useT('pi')
  const router = useRouter()
  const [tab, setTab] = useState<'unissued' | 'issued'>('unissued')
  const [brandFilter, setBrandFilter] = useState('all')

  const unissuedQ = useQuery({
    queryKey: ['pi-unissued', { brandFilter }],
    enabled: tab === 'unissued',
    queryFn: async () => {
      const r = await getUnissuedOrders({ brand: brandFilter === 'all' ? undefined : brandFilter })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
  })

  const issuedQ = useQuery({
    queryKey: ['pi-issued'],
    enabled: tab === 'issued',
    queryFn: async () => {
      const r = await getIssuedPis({})
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
  })

  const unissuedCount = unissuedQ.data?.length ?? 0
  const pendingCount = (unissuedQ.data ?? []).filter((o) => o.warning_pending).length
  const overdueCount = (unissuedQ.data ?? []).filter((o) => o.days_since_created > 3).length

  type UnissuedRow = NonNullable<typeof unissuedQ.data>[number]
  const unissuedColumns: ErpColumnDef<UnissuedRow>[] = [
    {
      id: 'order_id',
      accessorKey: 'order_id',
      header: t('col_order', 'Order'),
      cell: ({ row }) => <span className="text-xs font-mono">{row.original.order_id}</span>,
      meta: { label: t('col_order', 'Order'), sticky: 'left', width: '160px' },
    },
    {
      id: 'brand',
      accessorKey: 'brand',
      header: t('col_brand', 'Brand'),
      cell: ({ getValue }) => <span className="badge-status bg-muted">{String(getValue())}</span>,
      meta: { label: t('col_brand', 'Brand'), align: 'center', width: '80px' },
    },
    {
      id: 'sp_name',
      accessorKey: 'sp_name',
      header: t('col_sp', 'SP'),
      cell: ({ row }) => <span className="text-sm">{row.original.sp_name ?? row.original.sp_id}</span>,
      meta: { label: t('col_sp', 'SP'), width: '180px' },
    },
    {
      id: 'item_name',
      accessorKey: 'item_name',
      header: t('col_item', 'Item'),
      cell: ({ row }) => <span className="text-sm">{row.original.item_name ?? row.original.item_id}</span>,
      meta: { label: t('col_item', 'Item'), width: '180px' },
    },
    {
      id: 'color_name',
      accessorKey: 'color_name',
      header: t('col_color', 'Color'),
      cell: ({ row }) => <span className="text-xs">{row.original.color_name ?? '-'}</span>,
      meta: { label: t('col_color', 'Color'), width: '110px' },
    },
    {
      id: 'order_qty_m',
      accessorKey: 'order_qty_m',
      header: t('col_qty', 'Qty (m)'),
      cell: ({ getValue }) => <span className="cell-mono">{Number(getValue()).toLocaleString()}</span>,
      meta: { label: t('col_qty', 'Qty (m)'), align: 'right', width: '90px' },
    },
    {
      id: 'selling_price',
      accessorKey: 'selling_price',
      header: t('col_price', 'Price'),
      cell: ({ row }) => (
        <span className="cell-mono">
          {row.original.selling_price != null
            ? formatCurrency(Number(row.original.selling_price), (row.original.selling_currency ?? 'USD') as 'USD' | 'KRW')
            : '-'}
        </span>
      ),
      meta: { label: t('col_price', 'Price'), align: 'right', width: '100px' },
    },
    {
      id: 'po_number',
      accessorKey: 'po_number',
      header: t('col_po', 'PO #'),
      cell: ({ getValue }) => <span className="text-xs font-mono">{String(getValue() ?? '')}</span>,
      meta: { label: t('col_po', 'PO #'), width: '140px' },
    },
    {
      id: 'warning_pending',
      header: t('col_warn', 'Warn'),
      cell: ({ row }) =>
        row.original.warning_pending ? (
          <span title="PENDING / STD" className="text-warning inline-flex items-center gap-1">
            <AlertTriangle className="h-3.5 w-3.5" />
          </span>
        ) : null,
      meta: { label: t('col_warn', 'Warn'), align: 'center', width: '60px' },
    },
    {
      id: 'days_since_created',
      accessorKey: 'days_since_created',
      header: t('col_days', 'Days'),
      cell: ({ getValue }) => {
        const v = getValue() as number
        const cls = v > 3 ? 'text-danger font-bold' : v > 1 ? 'text-warning' : ''
        return <span className={`text-xs ${cls}`}>{v}d</span>
      },
      meta: { label: t('col_days', 'Days'), align: 'right', width: '70px' },
    },
  ]

  type IssuedRow = NonNullable<typeof issuedQ.data>['items'][number]
  const issuedColumns: ErpColumnDef<IssuedRow>[] = [
    {
      id: 'invoice_number',
      accessorKey: 'invoice_number',
      header: t('col_pi_no', 'PI #'),
      cell: ({ getValue }) => <span className="text-xs font-mono font-medium">{String(getValue())}</span>,
      meta: { label: t('col_pi_no', 'PI #'), sticky: 'left', width: '160px' },
    },
    {
      id: 'invoice_date',
      accessorKey: 'invoice_date',
      header: t('col_date', 'Date'),
      cell: ({ getValue }) => <span className="cell-mono text-xs">{String(getValue() ?? '-')}</span>,
      meta: { label: t('col_date', 'Date'), width: '110px' },
    },
    {
      id: 'sp_name',
      accessorKey: 'sp_name',
      header: t('col_sp', 'SP'),
      cell: ({ row }) => <span>{row.original.sp_name ?? row.original.sp_id}</span>,
      meta: { label: t('col_sp', 'SP'), width: '200px' },
    },
    {
      id: 'total_amount',
      accessorKey: 'total_amount',
      header: t('col_amount', 'Amount'),
      cell: ({ row }) => (
        <span className="cell-mono font-medium">
          {formatCurrency(Number(row.original.total_amount), (row.original.currency ?? 'USD') as 'USD' | 'KRW')}
        </span>
      ),
      meta: { label: t('col_amount', 'Amount'), align: 'right', width: '130px' },
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_status', 'Status'),
      cell: ({ getValue }) => <span className="badge-status bg-muted text-xs">{String(getValue())}</span>,
      meta: { label: t('col_status', 'Status'), align: 'center', width: '90px' },
    },
    {
      id: 'email_sent_at',
      accessorKey: 'email_sent_at',
      header: t('col_sent', 'Sent'),
      cell: ({ getValue }) => {
        const v = getValue() as string | null
        return v ? (
          <span className="text-xs text-success">{formatDateTime(v)}</span>
        ) : (
          <span className="text-xs text-muted-foreground">-</span>
        )
      },
      meta: { label: t('col_sent', 'Sent'), width: '140px' },
    },
    {
      id: 'pdf_storage_path',
      header: t('col_pdf', 'PDF'),
      cell: ({ row }) => (row.original.pdf_storage_path ? '📄' : '-'),
      meta: { label: t('col_pdf', 'PDF'), align: 'center', width: '60px' },
    },
  ]

  return (
    <div className="p-6 space-y-4">
      <PageHeader
        title={t('title', 'PI Management')}
        actions={
          <Button onClick={() => router.push('/pi/create')}>
            {t('create_new', '+ Create PI')}
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <KpiCard label={t('kpi_unissued', 'Unissued orders')} value={unissuedCount.toLocaleString()} />
        <KpiCard label={t('kpi_pending', 'PENDING / STD warnings')} value={pendingCount} tone="warning" />
        <KpiCard label={t('kpi_overdue', '>3 days overdue')} value={overdueCount} tone="danger" />
      </div>

      <ErpTabs
        items={[
          { key: 'unissued', label: t('tab_unissued', 'Unissued'), count: unissuedCount },
          { key: 'issued', label: t('tab_issued', 'Issued'), count: issuedQ.data?.total ?? 0 },
        ]}
        value={tab}
        onChange={(v) => setTab(v as 'unissued' | 'issued')}
      />

      {tab === 'unissued' ? (
        <ErpDataTable
          data={unissuedQ.data ?? []}
          columns={unissuedColumns}
          getRowId={(o) => o.order_id}
          pagination={{ pageSize: 100 }}
          enableRowSelection
          enableKeyboardNav
          enableExcelExport
          excelFilename="unissued-orders"
          urlSync="unissued"
          bulkActions={[
            {
              label: t('bulk_create_pi', 'Create PI'),
              onClick: (rows) => {
                const ids = rows.map((r) => r.order_id).join(',')
                router.push(`/pi/create?order_ids=${ids}`)
              },
            },
          ]}
          headerActions={
            <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} className="erp-select">
              <option value="all">{t('filter_all_brands', 'All brands')}</option>
              <option value="MK">MK</option>
              <option value="COACH">COACH</option>
              <option value="KS">KS</option>
              <option value="DOMESTIC">DOMESTIC</option>
            </select>
          }
          emptyState={{ title: t('empty_unissued', 'No unissued orders') }}
        />
      ) : (
        <ErpDataTable
          data={issuedQ.data?.items ?? []}
          columns={issuedColumns}
          getRowId={(p) => p.invoice_id}
          pagination={{ pageSize: 100 }}
          enableKeyboardNav
          enableExcelExport
          excelFilename="issued-pis"
          urlSync="issued"
          onRowDoubleClick={(row) => router.push(`/pi/${row.invoice_id}`)}
          emptyState={{ title: t('empty_issued', 'No PIs issued') }}
        />
      )}
    </div>
  )
}
