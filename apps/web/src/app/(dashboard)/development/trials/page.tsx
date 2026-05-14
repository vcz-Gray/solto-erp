'use client'

/**
 * 컬러 트라이얼 — D09 Screen 11 (D09e §5 보완)
 * KPI 박스 + 그리드 + 사이드 패널 (events + comments)
 * 4단계 상태 색상 행 + 컬러 스와치 + 사업부 카운트
 */

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useQueryState, parseAsString } from 'nuqs'
import { ErpDataTable, type ErpColumnDef, PageHeader } from '@solto/ui'
import { useT } from '@/i18n/use-t'
import { formatDate } from '@solto/shared'
import { getColorTrials, getTrialKpi } from '@/actions/dev-quality'
import { TrialKpiCard } from '@/components/trials/trial-kpi-card'
import { TrialSidePanel } from '@/components/trials/trial-side-panel'
import { StdCardsPanel } from '@/components/trials/std-cards-panel'

interface TrialRow {
  trial_id: number
  brand: string
  season: string
  item_id: string
  color_id: string | null
  trial_number: number | null
  trial_type: string | null
  dev_stage: string | null
  requester: string | null
  approver: string | null
  status: string | null
  status_color: string | null
  division: string | null
  swatch_image_url: string | null
  proto_factory_code: string | null
  mkt_factory_code: string | null
  previous_pantone: string | null
  comment_general: string | null
  ai_summary_kr: string | null
  sent_date: string | null
  created_at: string | null
  items?: { common_name: string | null } | null
  color_variants?: { color_name_en: string | null; pantone_code: string | null; base_color: string | null } | null
}

const COACH_STAGES = ['PROTO', 'LINE_OPENING', 'DP2', 'MW'] as const
const COACH_STAGE_LABELS: Record<string, string> = {
  PROTO: 'Proto',
  LINE_OPENING: 'LO',
  DP2: 'DP2',
  MW: 'MW',
}

const STATUS_BADGE: Record<string, string> = {
  DROP_HOLD: 'badge-red',
  PENDING_TRIAL: 'badge-purple',
  SENT_OUT: 'badge-yellow',
  APPROVED: 'badge-green',
}

const DIVISIONS = ['OUTLET', 'MAINLINE', 'AW', 'CDLOD'] as const
const STATUS_COLORS = ['DROP_HOLD', 'PENDING_TRIAL', 'SENT_OUT', 'APPROVED'] as const

export default function TrialsPage() {
  const t = useT('trials')
  const [view, setView] = useState<'trials' | 'std_cards'>('trials')
  const [season, setSeason] = useQueryState('season', parseAsString.withDefault('FA26'))
  const [brand, setBrand] = useQueryState('brand', parseAsString.withDefault('all'))
  const [statusColor, setStatusColor] = useQueryState('status_color', parseAsString.withDefault('all'))
  const [division, setDivision] = useQueryState('division', parseAsString.withDefault('all'))
  const [devStage, setDevStage] = useQueryState('dev_stage', parseAsString.withDefault('all'))
  const [approver, setApprover] = useQueryState('approver', parseAsString.withDefault(''))
  const [selected, setSelected] = useState<TrialRow | null>(null)

  const trialsQ = useQuery({
    queryKey: ['color-trials', season, brand, statusColor, division, devStage, approver],
    queryFn: async () => {
      const res = await getColorTrials({
        season: season ?? undefined,
        brand: brand !== 'all' ? brand! : undefined,
        status_color: statusColor !== 'all' ? statusColor! : undefined,
        division: division !== 'all' ? division! : undefined,
        dev_stage: devStage !== 'all' ? devStage! : undefined,
        approver: approver?.trim() ? approver.trim() : undefined,
      })
      return Array.isArray(res) ? (res as unknown as TrialRow[]) : []
    },
  })

  const kpiQ = useQuery({
    queryKey: ['trial-kpi', season, brand],
    queryFn: async () => {
      const res = await getTrialKpi({
        season: season ?? 'FA26',
        brand: brand !== 'all' ? brand! : undefined,
      })
      return res as unknown as {
        byStatus: Record<string, number>
        byDivision: Record<string, number>
        byDevStage?: Record<string, number>
        byLabDipRound?: Record<number, number>
        byApprover?: Record<string, number>
        total: number
      }
    },
  })

  const rows = trialsQ.data ?? []

  const columns: ErpColumnDef<TrialRow>[] = useMemo(
    () => [
      {
        id: 'swatch',
        header: t('col_swatch', 'Swatch'),
        cell: ({ row }) =>
          row.original.swatch_image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={row.original.swatch_image_url}
              alt="swatch"
              className="size-8 rounded border object-cover"
            />
          ) : (
            <div className="size-8 rounded border bg-gray-100" />
          ),
        meta: { label: t('col_swatch', 'Swatch'), width: '60px', align: 'center' },
      },
      {
        id: 'created_at',
        accessorKey: 'created_at',
        header: t('col_date', 'Date'),
        cell: ({ getValue }) => {
          const v = getValue() as string | null
          return <span className="text-xs cell-mono">{v ? formatDate(v) : '-'}</span>
        },
        meta: { label: t('col_date', 'Date'), width: '90px' },
      },
      {
        id: 'season',
        accessorKey: 'season',
        header: t('col_season', 'Season'),
        cell: ({ getValue, row }) => (
          <span className="text-xs">
            <span className="font-medium">{String(getValue() ?? '')}</span>
            <br />
            <span className="text-muted-foreground">{row.original.brand}</span>
          </span>
        ),
        meta: { label: t('col_season', 'Season'), width: '70px' },
      },
      {
        id: 'item',
        header: t('col_item', 'Item'),
        cell: ({ row }) => (
          <div className="text-xs">
            <p className="font-medium truncate">{row.original.items?.common_name ?? row.original.item_id}</p>
            <p className="text-muted-foreground font-mono text-[10px]">{row.original.item_id}</p>
          </div>
        ),
        meta: { label: t('col_item', 'Item'), width: '180px' },
      },
      {
        id: 'color',
        header: t('col_color', 'Color'),
        cell: ({ row }) => {
          const cv = row.original.color_variants
          return (
            <div className="text-xs">
              <p>{cv?.color_name_en ?? row.original.color_id ?? '-'}</p>
              {cv?.base_color && (
                <p className="text-muted-foreground text-[10px]">base: {cv.base_color}</p>
              )}
              {cv?.pantone_code && (
                <p className="font-mono text-[10px] text-muted-foreground">#{cv.pantone_code}</p>
              )}
            </div>
          )
        },
        meta: { label: t('col_color', 'Color'), width: '160px' },
      },
      {
        id: 'status_color',
        accessorKey: 'status_color',
        header: t('col_status', 'Status'),
        cell: ({ getValue }) => {
          const v = getValue() as string | null
          if (!v) return <span className="text-xs text-muted-foreground">-</span>
          const cls = STATUS_BADGE[v] ?? 'badge-gray'
          return <span className={`badge-status ${cls}`}>{v}</span>
        },
        meta: { label: t('col_status', 'Status'), width: '120px', align: 'center' },
      },
      {
        id: 'dev_stage',
        accessorKey: 'dev_stage',
        header: t('col_dev_stage', 'Stage'),
        cell: ({ row }) => {
          const s = row.original.dev_stage
          const tn = row.original.trial_number
          if (!s && !tn) return <span className="text-xs text-muted-foreground">-</span>
          return (
            <div className="text-xs">
              {s && (
                <span className="badge-status badge-blue text-[10px]">
                  {COACH_STAGE_LABELS[s] ?? s}
                </span>
              )}
              {tn ? (
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {tn === 1 ? '1st' : tn === 2 ? '2nd' : tn === 3 ? '3rd' : `${tn}th`} L/DIP
                </p>
              ) : null}
            </div>
          )
        },
        meta: { label: t('col_dev_stage', 'Stage'), width: '100px', align: 'center' },
      },
      {
        id: 'approver',
        accessorKey: 'approver',
        header: t('col_approver', 'Approver'),
        cell: ({ getValue }) => {
          const v = getValue() as string | null
          if (!v) return <span className="text-xs text-muted-foreground">-</span>
          const isJay = v.toLowerCase().includes('jay')
          return (
            <span className={`text-xs ${isJay ? 'font-semibold text-blue-700' : ''}`}>
              {v}
            </span>
          )
        },
        meta: { label: t('col_approver', 'Approver'), width: '100px' },
      },
      {
        id: 'division',
        accessorKey: 'division',
        header: t('col_division', 'Div'),
        cell: ({ getValue }) => (
          <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
        ),
        meta: { label: t('col_division', 'Division'), width: '90px' },
      },
      {
        id: 'proto_mkt',
        header: t('col_proto_mkt', 'PROTO / MKT'),
        cell: ({ row }) => (
          <span className="text-xs">
            {row.original.proto_factory_code && <span>{row.original.proto_factory_code}</span>}
            {row.original.proto_factory_code && row.original.mkt_factory_code && (
              <span className="text-muted-foreground"> → </span>
            )}
            {row.original.mkt_factory_code && <span>{row.original.mkt_factory_code}</span>}
            {!row.original.proto_factory_code && !row.original.mkt_factory_code && '-'}
          </span>
        ),
        meta: { label: t('col_proto_mkt', 'PROTO/MKT'), width: '110px', align: 'center' },
      },
      {
        id: 'requester',
        accessorKey: 'requester',
        header: t('col_requester', 'Requester'),
        cell: ({ getValue }) => (
          <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>
        ),
        meta: { label: t('col_requester', 'Requester'), width: '110px' },
      },
      {
        id: 'comment',
        accessorKey: 'comment_general',
        header: t('col_comment', 'Comment'),
        cell: ({ getValue, row }) => {
          const v = (getValue() as string | null) ?? row.original.ai_summary_kr ?? '-'
          return (
            <span className="text-xs truncate block max-w-[300px]" title={v}>
              {v}
            </span>
          )
        },
        meta: { label: t('col_comment', 'Comment'), width: '300px' },
      },
    ],
    [t],
  )

  const getRowClass = (row: TrialRow): string => {
    const s = row.status_color ?? ''
    return `row-${s.toLowerCase().replace(/_/g, '-')}`
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('title', '컬러 트라이얼')}
        subtitle={t('description', '4단계 상태 + 사업부별 KPI + 코멘트 스레드')}
      />

      <div className="border-b flex items-center gap-1">
        <button
          type="button"
          onClick={() => setView('trials')}
          className={`px-4 py-2 text-sm border-b-2 -mb-px transition ${
            view === 'trials'
              ? 'border-primary text-primary font-medium'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          {t('view_trials', '컬러 트라이얼')}
        </button>
        <button
          type="button"
          onClick={() => setView('std_cards')}
          className={`px-4 py-2 text-sm border-b-2 -mb-px transition ${
            view === 'std_cards'
              ? 'border-primary text-primary font-medium'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          {t('view_std_cards', 'STD Card 배포 (HENRY · VNP-012)')}
        </button>
      </div>

      {view === 'std_cards' && <StdCardsPanel />}

      {view === 'trials' && (
      <div className="grid grid-cols-1 lg:grid-cols-[280px,1fr] gap-4">
        <div className="space-y-3">
          <TrialKpiCard
            byStatus={kpiQ.data?.byStatus ?? {}}
            byDivision={kpiQ.data?.byDivision ?? {}}
            byDevStage={kpiQ.data?.byDevStage}
            byLabDipRound={kpiQ.data?.byLabDipRound}
            byApprover={kpiQ.data?.byApprover}
            total={kpiQ.data?.total ?? 0}
            season={season ?? 'FA26'}
            brand={brand !== 'all' ? (brand ?? undefined) : undefined}
          />

          <div className="rounded-lg border bg-card p-3 space-y-2">
            <label className="text-xs font-medium block">
              {t('filter_season', 'Season')}
              <input
                type="text"
                value={season ?? ''}
                onChange={(e) => setSeason(e.target.value || null)}
                className="erp-input w-full mt-1"
                placeholder="FA26"
              />
            </label>
            <label className="text-xs font-medium block">
              {t('filter_brand', 'Brand')}
              <select
                value={brand ?? 'all'}
                onChange={(e) => setBrand(e.target.value)}
                className="erp-select w-full mt-1"
              >
                <option value="all">{t('all', 'All')}</option>
                <option value="MK">MK</option>
                <option value="COACH">Coach</option>
                <option value="KS">Kate Spade</option>
              </select>
            </label>
            <label className="text-xs font-medium block">
              {t('filter_status', 'Status')}
              <select
                value={statusColor ?? 'all'}
                onChange={(e) => setStatusColor(e.target.value)}
                className="erp-select w-full mt-1"
              >
                <option value="all">{t('all', 'All')}</option>
                {STATUS_COLORS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium block">
              {t('filter_division', 'Division')}
              <select
                value={division ?? 'all'}
                onChange={(e) => setDivision(e.target.value)}
                className="erp-select w-full mt-1"
              >
                <option value="all">{t('all', 'All')}</option>
                {DIVISIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium block">
              {t('filter_dev_stage', 'Stage (Coach)')}
              <select
                value={devStage ?? 'all'}
                onChange={(e) => setDevStage(e.target.value)}
                className="erp-select w-full mt-1"
              >
                <option value="all">{t('all', 'All')}</option>
                {COACH_STAGES.map((s) => (
                  <option key={s} value={s}>{COACH_STAGE_LABELS[s]}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium block">
              {t('filter_approver', 'Approver')}
              <input
                type="text"
                value={approver ?? ''}
                onChange={(e) => setApprover(e.target.value || null)}
                placeholder="Jay / Tiffany"
                className="erp-input w-full mt-1"
              />
            </label>
          </div>
        </div>

        <div>
          <ErpDataTable
            isLoading={trialsQ.isLoading}
            data={rows}
            columns={columns}
            getRowId={(r) => String(r.trial_id)}
            getRowClassName={getRowClass}
            pagination="virtual"
            rowHeight={56}
            enableExcelExport
            excelFilename="color-trials"
            onRowClick={(row) => setSelected(row)}
          />
        </div>
      </div>
      )}

      <TrialSidePanel trial={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
