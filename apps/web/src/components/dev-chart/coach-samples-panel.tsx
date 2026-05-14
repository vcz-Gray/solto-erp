'use client'

/**
 * Coach 샘플 PO 패널 — dev-chart 화면 내부 view 토글
 * 원천: COD-006 (샘플오더) + COD-007 (시즌 재고) + COD __ai-needs #2 #3
 * D09 정합: 사이드바/페이지 추가 없음.
 */

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ErpDataTable, type ErpColumnDef, KpiCard } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { formatDate } from '@solto/shared'
import { getCoachSamples, getCoachSampleKpi } from '@/actions/coach-samples'
import { SampleCalendarView } from '@/components/dev-chart/sample-calendar-view'
import { CalendarDays, Table as TableIcon } from 'lucide-react'

interface SampleRow {
  sample_id: number
  sr_number: string | null
  po_code: string | null
  rmpo_number: string | null
  cm_number: string | null
  item_id: string
  color_id: string
  color_full_name: string | null
  season: string | null
  season_stage: string | null
  allocation_status: 'DONE' | 'PENDING' | null
  ecv_updated: boolean
  sr_stock: number | null
  actual_stock: number | null
  season_usage_m: number | null
  purpose: string | null
  io_date: string | null
  etd: string | null
  items?: { common_name: string | null } | null
  color_variants?: { color_name_en: string | null } | null
  business_partners?: { kr_display_name: string | null; legal_name: string | null } | null
}

const STAGE_BADGE: Record<string, string> = {
  PROTO: 'badge-blue',
  LO: 'badge-purple',
  DP2: 'badge-yellow',
  MW: 'badge-green',
}

export function CoachSamplesPanel() {
  const t = useT('coach_samples')
  const [mode, setMode] = useState<'table' | 'calendar'>('table')
  const [season, setSeason] = useState('FA FY27')
  const [stage, setStage] = useState('all')
  const [alloc, setAlloc] = useState('all')
  const [cm, setCm] = useState('')

  const samplesQ = useQuery({
    queryKey: ['coach-samples', season, stage, alloc, cm],
    queryFn: async () => {
      const r = await getCoachSamples({
        season,
        season_stage: stage !== 'all' ? stage : undefined,
        allocation_status: alloc !== 'all' ? alloc : undefined,
        cm_number: cm.trim() || undefined,
      })
      if (!r.success) throw new Error(r.error.message)
      return r.data as unknown as SampleRow[]
    },
  })

  const kpiQ = useQuery({
    queryKey: ['coach-samples-kpi', season],
    queryFn: async () => {
      const r = await getCoachSampleKpi({ season })
      if (!r.success) throw new Error(r.error.message)
      return r.data
    },
  })

  const rows = samplesQ.data ?? []
  const kpi = kpiQ.data

  const columns: ErpColumnDef<SampleRow>[] = [
    { id: 'etd', accessorKey: 'etd', header: 'ETD',
      cell: ({ getValue }) => <span className="text-xs cell-mono">{getValue() ? formatDate(String(getValue())) : '-'}</span>,
      meta: { label: 'ETD', width: '80px' } },
    { id: 'sp', header: 'SP',
      cell: ({ row }) => <span className="text-xs">{row.original.business_partners?.kr_display_name ?? row.original.business_partners?.legal_name ?? '-'}</span>,
      meta: { label: 'SP', width: '100px' } },
    { id: 'sr', accessorKey: 'sr_number', header: 'SR#',
      cell: ({ getValue }) => <span className="font-mono text-xs">{(getValue() as string | null) ?? '-'}</span>,
      meta: { label: 'SR#', width: '110px' } },
    { id: 'po', header: 'PO / RMPO',
      cell: ({ row }) => (
        <div className="text-xs font-mono">
          {row.original.po_code && <p>{row.original.po_code}</p>}
          {row.original.rmpo_number && <p className="text-muted-foreground">{row.original.rmpo_number}</p>}
        </div>
      ),
      meta: { label: 'PO/RMPO', width: '120px' } },
    { id: 'cm', accessorKey: 'cm_number', header: 'CM#',
      cell: ({ getValue }) => <span className="font-mono text-xs">{(getValue() as string | null) ?? '-'}</span>,
      meta: { label: 'CM#', width: '110px' } },
    { id: 'item', header: 'Item',
      cell: ({ row }) => (
        <div className="text-xs">
          <p className="truncate">{row.original.items?.common_name ?? row.original.item_id}</p>
        </div>
      ),
      meta: { label: 'Item', width: '200px' } },
    { id: 'color', header: 'Color',
      cell: ({ row }) => <span className="text-xs">{row.original.color_full_name ?? row.original.color_variants?.color_name_en ?? row.original.color_id}</span>,
      meta: { label: 'Color', width: '180px' } },
    { id: 'season_stage', header: 'Season / Stage',
      cell: ({ row }) => (
        <div className="text-xs">
          {row.original.season && <p>{row.original.season}</p>}
          {row.original.season_stage && (
            <span className={`badge-status ${STAGE_BADGE[row.original.season_stage] ?? 'badge-gray'} text-[10px]`}>
              {row.original.season_stage}
            </span>
          )}
        </div>
      ),
      meta: { label: 'Season/Stage', width: '110px' } },
    { id: 'sr_stock', accessorKey: 'sr_stock', header: 'SR',
      cell: ({ getValue }) => <span className="cell-mono text-xs">{Number(getValue() ?? 0).toFixed(1)}</span>,
      meta: { label: 'SR Stock', width: '70px', align: 'right' } },
    { id: 'season_usage_m', accessorKey: 'season_usage_m', header: 'Used',
      cell: ({ getValue }) => {
        const v = Number(getValue() ?? 0)
        return <span className={`cell-mono text-xs ${v > 0 ? 'text-blue-700 font-medium' : 'text-muted-foreground'}`}>{v.toFixed(1)}</span>
      },
      meta: { label: 'Used (m)', width: '70px', align: 'right' } },
    { id: 'actual_stock', header: 'Actual',
      cell: ({ row }) => {
        const sr = Number(row.original.sr_stock ?? 0)
        const ac = Number(row.original.actual_stock ?? 0)
        const gap = sr - ac
        return (
          <div className="text-xs text-right">
            <p className="cell-mono">{ac.toFixed(1)}</p>
            {gap !== 0 && (
              <p className={`text-[10px] ${gap > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {gap > 0 ? `-${gap.toFixed(1)}` : `+${(-gap).toFixed(1)}`}
              </p>
            )}
          </div>
        )
      },
      meta: { label: 'Actual', width: '80px', align: 'right' } },
    { id: 'purpose', accessorKey: 'purpose', header: 'Purpose',
      cell: ({ getValue }) => <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>,
      meta: { label: 'Purpose', width: '110px' } },
    { id: 'alloc', header: 'Alloc',
      cell: ({ row }) => (
        <div className="text-xs text-center">
          <span className={`badge-status ${row.original.allocation_status === 'DONE' ? 'badge-green' : 'badge-yellow'} text-[10px]`}>
            {row.original.allocation_status ?? '-'}
          </span>
          {row.original.ecv_updated && <p className="text-[10px] text-blue-700 mt-0.5">ECV ✓</p>}
        </div>
      ),
      meta: { label: 'Alloc', width: '80px', align: 'center' } },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 border rounded p-0.5 w-fit">
        <button
          type="button"
          onClick={() => setMode('table')}
          className={`px-3 py-1 text-xs rounded inline-flex items-center gap-1 ${
            mode === 'table' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
          }`}
        >
          <TableIcon className="size-3" /> {t('mode_table', '테이블')}
        </button>
        <button
          type="button"
          onClick={() => setMode('calendar')}
          className={`px-3 py-1 text-xs rounded inline-flex items-center gap-1 ${
            mode === 'calendar' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
          }`}
        >
          <CalendarDays className="size-3" /> {t('mode_calendar', '캘린더')}
        </button>
      </div>

      {mode === 'calendar' ? (
        <SampleCalendarView />
      ) : (
      <>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        <KpiCard label={t('kpi_total', '전체')} value={kpi?.total ?? 0} />
        <KpiCard label={t('kpi_sr', 'SR Stock')} value={`${(kpi?.srStockSum ?? 0).toFixed(1)} m`} />
        <KpiCard label={t('kpi_actual', '실재고')} value={`${(kpi?.actualStockSum ?? 0).toFixed(1)} m`} />
        <KpiCard label={t('kpi_used', '시즌 사용')} value={`${(kpi?.usageSum ?? 0).toFixed(1)} m`} tone="info" />
        <KpiCard
          label={t('kpi_gap', '재고 갭')}
          value={`${(kpi?.stockGap ?? 0).toFixed(1)} m`}
          tone={(kpi?.stockGap ?? 0) > 0 ? 'warning' : 'default'}
        />
      </div>

      <div className="flex items-center gap-3 flex-wrap text-xs">
        <label className="flex items-center gap-1">
          <span className="text-muted-foreground">Season:</span>
          <input value={season} onChange={(e) => setSeason(e.target.value)} className="erp-input" placeholder="FA FY27" />
        </label>
        <label className="flex items-center gap-1">
          <span className="text-muted-foreground">Stage:</span>
          <select value={stage} onChange={(e) => setStage(e.target.value)} className="erp-select">
            <option value="all">All</option>
            <option value="PROTO">Proto</option>
            <option value="LO">LO</option>
            <option value="DP2">DP2</option>
            <option value="MW">MW</option>
          </select>
        </label>
        <label className="flex items-center gap-1">
          <span className="text-muted-foreground">Alloc:</span>
          <select value={alloc} onChange={(e) => setAlloc(e.target.value)} className="erp-select">
            <option value="all">All</option>
            <option value="DONE">DONE</option>
            <option value="PENDING">PENDING</option>
          </select>
        </label>
        <label className="flex items-center gap-1">
          <span className="text-muted-foreground">CM:</span>
          <input value={cm} onChange={(e) => setCm(e.target.value)} placeholder="T-82664" className="erp-input" />
        </label>
      </div>

      {kpi && Object.keys(kpi.byPurpose).length > 0 && (
        <div className="rounded border bg-card p-3">
          <p className="text-xs font-semibold mb-1">{t('purpose_breakdown', '용도별 사용 m수')}</p>
          <div className="flex gap-3 flex-wrap">
            {Object.entries(kpi.byPurpose)
              .sort(([, a], [, b]) => (b as number) - (a as number))
              .map(([k, v]) => (
                <div key={k} className="text-xs">
                  <span className="text-muted-foreground">{k}: </span>
                  <span className="font-mono font-medium">{(v as number).toFixed(1)}m</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {samplesQ.isLoading ? (
        <p className="text-sm text-muted-foreground">{t('loading', 'Loading...')}</p>
      ) : (
        <ErpDataTable
          isLoading={samplesQ.isLoading}
          data={rows}
          columns={columns}
          getRowId={(r) => String(r.sample_id)}
          pagination="virtual"
          rowHeight={48}
          enableExcelExport
          excelFilename="coach-samples"
        />
      )}
      </>
      )}
    </div>
  )
}
