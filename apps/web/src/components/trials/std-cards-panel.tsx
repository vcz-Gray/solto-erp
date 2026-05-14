'use client'

/**
 * STD Card 배포 패널 — std-list 페이지 내부 서브뷰
 * 원천: VNP-012 (HENRY-COACH & KS STD CARD DISTRIBUTION)
 * D09 정합: 신규 사이드바 항목 없음. /development/std-list 의 sub-tab.
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/i18n/use-t'
import { ErpDataTable, type ErpColumnDef, KpiCard, Button } from '@solto/ui'
import { Send } from 'lucide-react'
import { formatDate } from '@solto/shared'
import { getStdCards, updateStdCardStatus } from '@/actions/std-cards'

interface CardRow {
  dist_id: number
  brand: string
  sp_id: string | null
  sp_name_raw: string | null
  cm_code: string
  description: string | null
  color: string | null
  type_of_standard: string | null
  remark: string | null
  extra_20_pct: boolean
  std_card_status: 'done' | 'hold'
  invoice_no: string | null
  awb_no: string | null
  date_sent: string | null
  attn_name: string | null
  notes: string | null
  sp?: { kr_display_name: string | null; legal_name: string | null } | null
}

export function StdCardsPanel() {
  const t = useT('std_cards')
  const qc = useQueryClient()
  const [brand, setBrand] = useState<string>('all')
  const [status, setStatus] = useState<'all' | 'done' | 'hold'>('all')
  const [cmSearch, setCmSearch] = useState('')

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['std-cards', brand, status, cmSearch],
    queryFn: async () => {
      const r = await getStdCards({
        brand: brand !== 'all' ? brand : undefined,
        status: status !== 'all' ? status : undefined,
        cm_code: cmSearch.trim() || undefined,
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data as unknown as CardRow[]
    },
  })

  const sendMut = useMutation({
    mutationFn: async (input: { dist_id: number }) => {
      const r = await updateStdCardStatus({
        dist_id: input.dist_id,
        status: 'done',
      })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      toast.success(t('marked_sent', 'Marked as sent'))
      qc.invalidateQueries({ queryKey: ['std-cards'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const counts = {
    total: rows.length,
    done: rows.filter((r) => r.std_card_status === 'done').length,
    hold: rows.filter((r) => r.std_card_status === 'hold').length,
    coach: rows.filter((r) => r.brand === 'COACH').length,
    ks: rows.filter((r) => r.brand === 'KS').length,
  }

  const columns: ErpColumnDef<CardRow>[] = [
    {
      id: 'brand',
      accessorKey: 'brand',
      header: t('col_brand', 'Brand'),
      cell: ({ getValue }) => {
        const b = String(getValue() ?? '')
        return (
          <span className={`badge-status ${b === 'COACH' ? 'badge-orange' : 'badge-pink'} text-[10px]`}>
            {b}
          </span>
        )
      },
      meta: { label: 'Brand', width: '70px', align: 'center' },
    },
    {
      id: 'cm_code',
      accessorKey: 'cm_code',
      header: t('col_cm', 'CM #'),
      cell: ({ getValue }) => (
        <span className="font-mono text-xs">{String(getValue() ?? '-')}</span>
      ),
      meta: { label: 'CM #', width: '110px' },
    },
    {
      id: 'description',
      header: t('col_desc', 'Description'),
      cell: ({ row }) => (
        <span className="text-xs truncate block max-w-[240px]" title={row.original.description ?? undefined}>
          {row.original.description ?? '-'}
        </span>
      ),
      meta: { label: 'Description', width: '240px' },
    },
    {
      id: 'color',
      accessorKey: 'color',
      header: t('col_color', 'Color'),
      cell: ({ getValue }) => (
        <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
      ),
      meta: { label: 'Color', width: '150px' },
    },
    {
      id: 'type',
      accessorKey: 'type_of_standard',
      header: t('col_type', 'Type'),
      cell: ({ getValue }) => (
        <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
      ),
      meta: { label: 'Type', width: '110px' },
    },
    {
      id: 'extra_20',
      accessorKey: 'extra_20_pct',
      header: t('col_20pct', '#20'),
      cell: ({ getValue }) =>
        getValue() ? <span className="text-blue-700 text-xs">+20%</span> : <span className="text-muted-foreground">-</span>,
      meta: { label: '#20', width: '50px', align: 'center' },
    },
    {
      id: 'sp',
      header: t('col_sp', 'SP'),
      cell: ({ row }) => (
        <span className="text-xs">
          {row.original.sp?.kr_display_name ?? row.original.sp?.legal_name ?? row.original.sp_name_raw ?? '-'}
        </span>
      ),
      meta: { label: 'SP', width: '120px' },
    },
    {
      id: 'invoice',
      accessorKey: 'invoice_no',
      header: t('col_invoice', 'Invoice'),
      cell: ({ getValue }) => (
        <span className="font-mono text-[10px]">{(getValue() as string | null) ?? '-'}</span>
      ),
      meta: { label: 'Invoice', width: '110px' },
    },
    {
      id: 'awb',
      accessorKey: 'awb_no',
      header: t('col_awb', 'AWB'),
      cell: ({ getValue }) => (
        <span className="font-mono text-[10px]">{(getValue() as string | null) ?? '-'}</span>
      ),
      meta: { label: 'AWB', width: '120px' },
    },
    {
      id: 'date_sent',
      accessorKey: 'date_sent',
      header: t('col_sent', 'Date Sent'),
      cell: ({ getValue }) => {
        const v = getValue() as string | null
        return <span className="text-xs cell-mono">{v ? formatDate(v) : '-'}</span>
      },
      meta: { label: 'Date Sent', width: '90px' },
    },
    {
      id: 'attn',
      accessorKey: 'attn_name',
      header: t('col_attn', 'Attn'),
      cell: ({ getValue }) => (
        <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
      ),
      meta: { label: 'Attn', width: '120px' },
    },
    {
      id: 'status',
      accessorKey: 'std_card_status',
      header: t('col_status', 'Status'),
      cell: ({ row }) => {
        const s = row.original.std_card_status
        if (s === 'done') {
          return <span className="badge-status badge-green text-[10px]">DONE ✓</span>
        }
        return (
          <button
            type="button"
            onClick={() => sendMut.mutate({ dist_id: row.original.dist_id })}
            disabled={sendMut.isPending}
            className="text-xs text-info hover:underline inline-flex items-center gap-1 disabled:opacity-50"
          >
            <Send className="h-3 w-3" /> {t('mark_done', 'Mark sent')}
          </button>
        )
      },
      meta: { label: 'Status', width: '110px', align: 'center' },
    },
  ]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard label={t('kpi_total', 'Total')} value={counts.total} />
        <KpiCard label={t('kpi_done', 'Done')} value={counts.done} tone="success" />
        <KpiCard label={t('kpi_hold', 'Hold')} value={counts.hold} tone="warning" />
        <KpiCard label="COACH" value={counts.coach} />
        <KpiCard label="KS" value={counts.ks} />
      </div>

      <div className="flex items-center gap-3 flex-wrap text-xs">
        <label className="flex items-center gap-1">
          <span className="text-muted-foreground">Brand:</span>
          <select value={brand} onChange={(e) => setBrand(e.target.value)} className="erp-select">
            <option value="all">All</option>
            <option value="COACH">COACH</option>
            <option value="KS">KS</option>
          </select>
        </label>
        <label className="flex items-center gap-1">
          <span className="text-muted-foreground">Status:</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            className="erp-select"
          >
            <option value="all">All</option>
            <option value="done">DONE</option>
            <option value="hold">HOLD</option>
          </select>
        </label>
        <label className="flex items-center gap-1">
          <span className="text-muted-foreground">CM:</span>
          <input
            value={cmSearch}
            onChange={(e) => setCmSearch(e.target.value)}
            placeholder="T-9788"
            className="erp-input"
          />
        </label>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('loading', 'Loading...')}</p>
      ) : (
        <ErpDataTable
          isLoading={isLoading}
          data={rows}
          columns={columns}
          getRowId={(r) => String(r.dist_id)}
          pagination="virtual"
          rowHeight={48}
          enableExcelExport
          excelFilename="std-card-distributions"
          getRowClassName={(r) => (r.std_card_status === 'hold' ? 'row-yellow' : '')}
        />
      )}
    </div>
  )
}
