'use client'

import { useT } from '@/i18n/use-t';
import { ErpDataTable, type ErpColumnDef } from '@solto/ui'
import { formatDate } from '@solto/shared'

interface Trial {
  id: number
  brand: string
  season: string
  item: string
  color: string
  trial_num: number
  type: string
  approver: string | null
  status: string
  ai_summary: string | null
  date: string
  stage?: string
}

const MOCK_TRIALS: Trial[] = [
  { id: 1, brand: 'MK', season: 'FA27', item: 'MK SIG SM', color: 'BROWN', trial_num: 2, type: 'ETD', approver: 'Tiffany', status: 'APPROVED', ai_summary: '전 항목 승인. 벌크 진행 가능.', date: '2026-04-10' },
  { id: 2, brand: 'COACH', season: 'FA27', item: 'T-79788-88', color: 'P25888', trial_num: 1, type: 'LAB_DIP', approver: 'Jay', status: 'APPROVED_WITH_COMMENTS', ai_summary: null, date: '2026-04-12', stage: 'LINE_OPENING' },
  { id: 3, brand: 'MK', season: 'FA27', item: 'MK SOLTO SAFFIANO 0.8mm', color: 'NAVY', trial_num: 3, type: 'ETD', approver: 'Amanda', status: 'REJECTED', ai_summary: '옵틱화이트 리젝 — 노란 톤 수정 필요', date: '2026-04-08' },
  { id: 4, brand: 'MK', season: 'SP28', item: 'MK SIG MD', color: 'BLACK', trial_num: 1, type: 'ETD', approver: null, status: 'SUBMITTED', ai_summary: null, date: '2026-04-15' },
]

const STATUS_KEYS: Record<string, { key: string; color: string }> = {
  SUBMITTED: { key: 'status_submitted', color: 'badge-blue' },
  APPROVED: { key: 'status_approved', color: 'badge-green' },
  APPROVED_WITH_COMMENTS: { key: 'status_approved_comments', color: 'badge-yellow' },
  REJECTED: { key: 'status_rejected', color: 'badge-red' },
  CARRY_OVER: { key: 'status_carry_over', color: 'badge-gray' },
}

export default function TrialsPage() {
  const t = useT('trials')

  const columns: ErpColumnDef<Trial>[] = [
    {
      id: 'status',
      accessorKey: 'status',
      header: t('col_status', 'Status'),
      cell: ({ getValue }) => {
        const meta = STATUS_KEYS[String(getValue())] ?? { key: 'status_submitted', color: 'bg-gray-100' }
        return <span className={`badge-status ${meta.color}`}>{t(meta.key)}</span>
      },
      meta: { label: t('col_status', 'Status'), align: 'center' },
    },
    {
      id: 'brand',
      accessorKey: 'brand',
      header: t('col_brand', 'Brand'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${getValue() === 'MK' ? 'badge-blue' : 'badge-purple'}`}>
          {String(getValue())}
        </span>
      ),
      meta: { label: t('col_brand', 'Brand') },
    },
    { id: 'season', accessorKey: 'season', header: t('col_season', 'Season'), meta: { label: t('col_season', 'Season') } },
    {
      id: 'stage',
      accessorKey: 'stage',
      header: t('col_stage', 'Stage'),
      cell: ({ getValue }) => <span className="text-xs">{(getValue() as string) ?? '-'}</span>,
      meta: { label: t('col_stage', 'Stage') },
    },
    {
      id: 'item',
      accessorKey: 'item',
      header: t('col_item', 'Item'),
      cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
      meta: { label: t('col_item', 'Item') },
    },
    { id: 'color', accessorKey: 'color', header: t('col_color', 'Color'), meta: { label: t('col_color', 'Color') } },
    {
      id: 'trial_num',
      header: t('col_trial_num', 'Trial #'),
      cell: ({ row }) => (
        <span>
          {row.original.trial_num}
          {row.original.type === 'LAB_DIP' ? ' L/DIP' : ' ETD'}
        </span>
      ),
      meta: { label: t('col_trial_num', 'Trial #'), align: 'center' },
    },
    {
      id: 'approver',
      accessorKey: 'approver',
      header: t('col_approver', 'Approver'),
      cell: ({ getValue }) => {
        const v = getValue() as string | null
        return v ? <span>{v}</span> : <span className="text-muted-foreground">-</span>
      },
      meta: { label: t('col_approver', 'Approver') },
    },
    {
      id: 'date',
      accessorKey: 'date',
      header: t('col_date', 'Date'),
      cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
      meta: { label: t('col_date', 'Date') },
    },
    {
      id: 'ai_summary',
      accessorKey: 'ai_summary',
      header: t('col_ai_summary', 'AI summary'),
      cell: ({ getValue }) => {
        const v = getValue() as string | null
        if (!v) return <span className="text-muted-foreground">-</span>
        return (
          <span className="text-xs text-purple-600 max-w-[200px] truncate block" title={v}>
            🤖 {v}
          </span>
        )
      },
      meta: { label: t('col_ai_summary', 'AI summary') },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'Color Trials')}</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">{t('register', '+ Register trial')}</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">{t('import_comments', 'Import MK Comment AI')}</button>
        </div>
      </div>

      <ErpDataTable
        data={MOCK_TRIALS}
        columns={columns}
        getRowId={(t) => String(t.id)}
      />
    </div>
  )
}
