'use client'

/**
 * PI 관리 — 발행된 PI 목록만 표시 (메인 뷰)
 * 미발행 오더는 /pi/create 에서 선택 (위클리 → "Create PI" 진입점)
 */

import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ErpDataTable, type ErpColumnDef, PageHeader, Button } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { formatCurrency, formatDateTime } from '@solto/shared'
import { getIssuedPis, getPiPdfUrl } from '@/actions/invoices'
import { toast } from 'sonner'
import { Download } from 'lucide-react'

export default function PiPage() {
  const t = useT('pi')
  const router = useRouter()

  const issuedQ = useQuery({
    queryKey: ['pi-issued'],
    queryFn: async () => {
      const r = await getIssuedPis({})
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
  })

  type IssuedRow = NonNullable<typeof issuedQ.data>['items'][number]
  const columns: ErpColumnDef<IssuedRow>[] = [
    {
      id: 'invoice_number',
      accessorKey: 'invoice_number',
      header: t('col_pi_no', 'PI #'),
      cell: ({ getValue, row }) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            router.push(`/pi/${row.original.invoice_id}`)
          }}
          className="text-xs font-mono font-medium text-primary hover:underline"
        >
          {String(getValue())}
        </button>
      ),
      meta: { label: t('col_pi_no', 'PI #'), sticky: 'left', width: '160px' },
    },
    {
      id: 'pi_status',
      accessorKey: 'pi_status',
      header: t('col_pi_status', 'Status'),
      cell: ({ getValue }) => {
        const v = String(getValue() ?? 'FIRM')
        return (
          <span
            className={`badge-status text-xs ${
              v === 'TENTATIVE' ? 'bg-warning/20 text-warning-foreground' : 'bg-success/20 text-success-foreground'
            }`}
          >
            {v}
          </span>
        )
      },
      meta: { label: t('col_pi_status', 'Status'), align: 'center', width: '100px' },
    },
    {
      id: 'invoice_date',
      accessorKey: 'invoice_date',
      header: t('col_date', 'Issue Date'),
      cell: ({ getValue }) => <span className="cell-mono text-xs">{String(getValue() ?? '-')}</span>,
      meta: { label: t('col_date', 'Issue Date'), width: '110px' },
    },
    {
      id: 'sp_name',
      accessorKey: 'sp_name',
      header: t('col_sp', 'Customer'),
      cell: ({ row }) => <span>{row.original.sp_name ?? row.original.sp_id}</span>,
      meta: { label: t('col_sp', 'Customer'), width: '220px' },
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
      meta: { label: t('col_amount', 'Amount'), align: 'right', width: '140px' },
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_workflow', 'Workflow'),
      cell: ({ getValue }) => <span className="badge-status bg-muted text-xs">{String(getValue())}</span>,
      meta: { label: t('col_workflow', 'Workflow'), align: 'center', width: '100px' },
    },
    {
      id: 'email_sent_at',
      accessorKey: 'email_sent_at',
      header: t('col_sent', 'Email Sent'),
      cell: ({ getValue }) => {
        const v = getValue() as string | null
        return v ? (
          <span className="text-xs text-success">{formatDateTime(v)}</span>
        ) : (
          <span className="text-xs text-muted-foreground">-</span>
        )
      },
      meta: { label: t('col_sent', 'Email Sent'), width: '150px' },
    },
    {
      id: 'pdf_storage_path',
      header: t('col_pdf', 'PDF'),
      cell: ({ row }) => {
        if (!row.original.pdf_storage_path) return <span className="text-muted-foreground">-</span>
        return (
          <button
            type="button"
            className="inline-flex items-center gap-1 text-primary hover:underline text-xs"
            onClick={async (e) => {
              e.stopPropagation()
              const r = await getPiPdfUrl({ invoice_id: row.original.invoice_id })
              if (!r.success) {
                toast.error(r.error.message)
                return
              }
              window.open(r.data.url, '_blank', 'noopener,noreferrer')
            }}
            title={t('open_pdf', 'Open PDF')}
          >
            <Download className="h-3 w-3" />
            <span>PDF</span>
          </button>
        )
      },
      meta: { label: t('col_pdf', 'PDF'), align: 'center', width: '80px' },
    },
  ]

  return (
    <div className="p-6 space-y-4 flex flex-col flex-1 min-h-0">
      <PageHeader
        title={t('title', 'PI Management')}
        subtitle={t('subtitle', 'Issued Proforma Invoices')}
        actions={
          <Button onClick={() => router.push('/pi/create')}>
            {t('create_new', '+ Create PI')}
          </Button>
        }
      />

      <ErpDataTable
        isLoading={issuedQ.isLoading}
        fitToViewport
        data={issuedQ.data?.items ?? []}
        columns={columns}
        getRowId={(p) => p.invoice_id}
        pagination={{ pageSize: 100 }}
        enableKeyboardNav
        enableExcelExport
        excelFilename="pi-list"
        urlSync
        onRowDoubleClick={(row) => router.push(`/pi/${row.invoice_id}`)}
        emptyState={{
          title: t('empty_title', 'No PIs issued yet'),
          description: t('empty_desc', 'Click "+ Create PI" or generate from the Weekly view.'),
        }}
      />
    </div>
  )
}
