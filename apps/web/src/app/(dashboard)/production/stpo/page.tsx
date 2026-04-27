'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { formatDate, formatNumber } from '@solto/shared'

interface MockStpo {
  po_id: string
  factory: string
  item: string
  color: string
  total_qty: number
  stock_qty: number
  ml_shortage?: number
  status: string
  issued_date: string
}

const MOCK_STPO: MockStpo[] = [
  { po_id: 'STPO-26-001', factory: '유성', item: 'MK SIG SM', color: 'BROWN', total_qty: 500, stock_qty: 50, status: 'COMPLETED', issued_date: '2026-02-01' },
  { po_id: 'STPO-26-002', factory: 'FULIN', item: 'T-83809-92', color: 'SIGCTEXT BROWN', total_qty: 5, stock_qty: 0, status: 'COMPLETED', issued_date: '2026-01-10' },
  { po_id: 'STPO-26-003', factory: '유성', item: 'MK SIG SM', color: 'BLACK', total_qty: 1000, stock_qty: 0, status: 'IN_PRODUCTION', issued_date: '2026-03-15' },
  { po_id: 'STPO-26-010', factory: '유성', item: 'MK SIG SM', color: 'BLACK', total_qty: 3000, stock_qty: 200, status: 'ISSUED', issued_date: '2026-04-05' },
  { po_id: 'STPO-26-015', factory: 'FULIN', item: 'T-83809-92', color: 'NAVY - P18832', total_qty: 100, stock_qty: 92, ml_shortage: 8, status: 'DRAFT', issued_date: '2026-04-20' },
  { po_id: 'STPO-26-016', factory: 'FULIN', item: 'Nappa PU 0.78mm', color: 'CREAM', total_qty: 500, stock_qty: 420, ml_shortage: 80, status: 'DRAFT', issued_date: '2026-04-21' },
]

const ML_THRESHOLD_M = 10

const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'badge-gray',
  ISSUED: 'badge-blue',
  IN_PRODUCTION: 'badge-yellow',
  COMPLETED: 'badge-green',
}

export default function STPOPage() {
  const t = useT('stpo')

  const mlShortageNegotiable = MOCK_STPO.filter((s) => s.ml_shortage && s.ml_shortage <= ML_THRESHOLD_M)
  const mlShortageNeedsProduction = MOCK_STPO.filter((s) => s.ml_shortage && s.ml_shortage > ML_THRESHOLD_M)

  const columns: ErpColumnDef<MockStpo>[] = [
    {
      id: 'po_id',
      accessorKey: 'po_id',
      header: t('col_stpo', 'STPO #'),
      cell: ({ getValue }) => <span className="font-mono text-xs font-medium">{String(getValue())}</span>,
      meta: { label: t('col_stpo', 'STPO #') },
    },
    { id: 'factory', accessorKey: 'factory', header: t('col_factory', 'Factory'), meta: { label: t('col_factory', 'Factory') } },
    { id: 'item', accessorKey: 'item', header: t('col_item', 'Item'), meta: { label: t('col_item', 'Item') } },
    { id: 'color', accessorKey: 'color', header: t('col_color', 'Color'), meta: { label: t('col_color', 'Color') } },
    {
      id: 'total_qty',
      accessorKey: 'total_qty',
      header: t('col_total_qty', 'Total qty (m)'),
      cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>,
      meta: { label: t('col_total_qty', 'Total qty (m)'), align: 'right' },
    },
    {
      id: 'stock_qty',
      accessorKey: 'stock_qty',
      header: t('col_ml_used', 'ML used (m)'),
      cell: ({ getValue }) => {
        const v = Number(getValue())
        return v > 0 ? <span className="text-blue-600 cell-mono">{formatNumber(v)}</span> : <span className="text-muted-foreground">-</span>
      },
      meta: { label: t('col_ml_used', 'ML used (m)'), align: 'right' },
    },
    {
      id: 'ml_shortage',
      accessorKey: 'ml_shortage',
      header: t('col_ml_shortage', 'ML short'),
      cell: ({ row }) => {
        const v = row.original.ml_shortage
        if (!v) return <span className="text-muted-foreground">-</span>
        const isNeg = v <= ML_THRESHOLD_M
        return (
          <span
            className={`badge-status ${isNeg ? 'badge-yellow' : 'badge-red'}`}
            title={isNeg ? t('tooltip_negotiable', 'Negotiable with buyer (≤10m)') : t('tooltip_needs_prod', 'Needs additional production (>10m)')}
          >
            {v}m
          </span>
        )
      },
      meta: { label: t('col_ml_shortage', 'ML short'), align: 'right' },
    },
    {
      id: 'new_prod',
      header: t('col_new_prod', 'New prod (m)'),
      cell: ({ row }) => (
        <span className="cell-mono">{formatNumber(row.original.total_qty - row.original.stock_qty)}</span>
      ),
      meta: { label: t('col_new_prod', 'New prod (m)'), align: 'right' },
    },
    {
      id: 'issued_date',
      accessorKey: 'issued_date',
      header: t('col_issued', 'Issued'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_issued', 'Issued') },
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

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'STPO Orders')}</h1>
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">
          {t('new_stpo', '+ New STPO')}
        </button>
      </div>

      {(mlShortageNegotiable.length > 0 || mlShortageNeedsProduction.length > 0) && (
        <div className="card-elevated p-4 border-l-4 border-l-amber-500 bg-amber-50/50">
          <div className="flex items-start gap-3">
            <div className="text-amber-600 text-lg">⚠️</div>
            <div className="flex-1 space-y-2">
              <p className="text-sm font-semibold">{t('ml_alert_title', 'ML stock shortage alerts')}</p>
              {mlShortageNegotiable.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  <span className="badge-status badge-yellow mr-2">{t('ml_negotiable_label', 'Negotiate with buyer')}</span>
                  {t('ml_negotiable_desc', '≤ {threshold}m short: {n} — can ship as-is after buyer agreement', { threshold: ML_THRESHOLD_M, n: mlShortageNegotiable.length })}
                </p>
              )}
              {mlShortageNeedsProduction.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  <span className="badge-status badge-red mr-2">{t('ml_needs_prod_label', 'Needs production')}</span>
                  {t('ml_needs_prod_desc', '> {threshold}m short: {n} — STPO production order required', { threshold: ML_THRESHOLD_M, n: mlShortageNeedsProduction.length })}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        {['DRAFT', 'ISSUED', 'IN_PRODUCTION', 'COMPLETED'].map((status) => (
          <div key={status} className="card-elevated p-4">
            <p className="text-sm text-muted-foreground">{status}</p>
            <p className="text-2xl font-bold">{MOCK_STPO.filter((s) => s.status === status).length}</p>
          </div>
        ))}
      </div>

      <ErpDataTable
        data={MOCK_STPO}
        columns={columns}
        getRowId={(s) => s.po_id}
      />
    </div>
  )
}
