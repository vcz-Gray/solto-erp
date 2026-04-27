'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { formatNumber } from '@solto/shared'

interface ML {
  ml_id: number
  season: string
  item: string
  color: string
  factory: string
  remaining: number
  recolor: string
  target_season: string | null
  status: string
}

const MOCK_ML: ML[] = [
  { ml_id: 1, season: 'FA26', item: 'MK SIG SM', color: 'BROWN', factory: 'FULIN', remaining: 50, recolor: 'YES', target_season: 'FA27', status: 'ACTIVE' },
  { ml_id: 2, season: 'SP26', item: 'MK SOLTO SAFFIANO 0.8mm', color: 'NAVY', factory: '유성', remaining: 30, recolor: 'PENDING', target_season: null, status: 'ACTIVE' },
  { ml_id: 3, season: 'TR25', item: 'MK SIG MD', color: 'BLACK', factory: 'FULIN', remaining: 120, recolor: 'NO', target_season: null, status: 'ACTIVE' },
  { ml_id: 4, season: 'HO25', item: 'MK SOLTO CROSSGRAIN 1.0mm', color: 'ACORN', factory: 'FULIN', remaining: 0, recolor: 'YES', target_season: 'SP26', status: 'CONSUMED' },
]

export default function MLPage() {
  const t = useT('ml_inventory')

  const totalML = MOCK_ML.filter((m) => m.status === 'ACTIVE').reduce((s, m) => s + m.remaining, 0)

  const columns: ErpColumnDef<ML>[] = [
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_status', 'Status'),
      cell: ({ getValue }) => {
        const s = String(getValue())
        return (
          <span
            className={`badge-status ${
              s === 'ACTIVE' ? 'badge-blue' : s === 'CONSUMED' ? 'badge-green' : 'badge-gray'
            }`}
          >
            {s}
          </span>
        )
      },
      meta: { label: t('col_status', 'Status'), align: 'center' },
    },
    { id: 'season', accessorKey: 'season', header: t('col_season', 'Season'), meta: { label: t('col_season', 'Season') } },
    {
      id: 'item',
      accessorKey: 'item',
      header: t('col_item', 'Item'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_item', 'Item') },
    },
    { id: 'color', accessorKey: 'color', header: t('col_color', 'Color'), meta: { label: t('col_color', 'Color') } },
    { id: 'factory', accessorKey: 'factory', header: t('col_factory', 'Factory'), meta: { label: t('col_factory', 'Factory') } },
    {
      id: 'remaining',
      accessorKey: 'remaining',
      header: t('col_remaining', 'Remaining (m)'),
      cell: ({ getValue }) => <span className="cell-mono">{formatNumber(Number(getValue()))}</span>,
      meta: { label: t('col_remaining', 'Remaining (m)'), align: 'right' },
    },
    {
      id: 'recolor',
      accessorKey: 'recolor',
      header: t('col_recolor', 'Recolor'),
      cell: ({ getValue }) => {
        const v = String(getValue())
        return v === 'YES' ? t('recolor_yes', '✅ OK') : v === 'NO' ? t('recolor_no', '❌ Not possible') : t('recolor_pending', '⏳ Evaluating')
      },
      meta: { label: t('col_recolor', 'Recolor'), align: 'center' },
    },
    {
      id: 'target_season',
      accessorKey: 'target_season',
      header: t('col_target_season', 'Target season'),
      cell: ({ getValue }) => <span>{String(getValue() ?? '-')}</span>,
      meta: { label: t('col_target_season', 'Target season') },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">{t('title', 'ML Management')}</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_total', 'Total ML stock')}</p>
          <p className="text-2xl font-bold">{formatNumber(totalML)}m</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_consumption', 'Consumption')}</p>
          <p className="text-2xl font-bold">78%</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">{t('kpi_recolor_pending', 'Recolor pending')}</p>
          <p className="text-2xl font-bold">{MOCK_ML.filter((m) => m.recolor === 'PENDING').length}</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('register', '+ Register ML (season-end)')}</button>
        <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('request_recolor', 'Request recolor')}</button>
      </div>

      <ErpDataTable
        data={MOCK_ML}
        columns={columns}
        getRowId={(m) => String(m.ml_id)}
        footerExtra={
          <div className="rounded-xl border bg-muted/30 p-4 text-sm">
            <p className="font-semibold mb-2">{t('rules_title', 'ML rules')}</p>
            <ul className="space-y-1 text-muted-foreground">
              <li>{t('rule_1', 'PO < 300m: all remaining = ML')}</li>
              <li>{t('rule_2', '300–1,000m: excess of 5% = ML')}</li>
              <li>{t('rule_3', '1,000–3,000m: excess of 3% = ML')}</li>
              <li>{t('rule_4', '※ Applied to FULIN (VN) and Korean factories (Yousung/Ssione/CNS)')}</li>
            </ul>
          </div>
        }
      />
    </div>
  )
}
