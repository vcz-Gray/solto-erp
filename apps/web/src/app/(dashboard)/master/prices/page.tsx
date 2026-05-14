'use client'

/**
 * 단가 관리 — D09 §M1.4 + §3435
 * 다차원 단가: item × bp(SP) × destination_country × incoterm × price_source × min_qty
 * 라이브 DB price_lists + price_list_items 직접 연결.
 */

import { useState, useMemo } from 'react'
import { useT } from '@/i18n/use-t'
import { ErpDataTable, type ErpColumnDef, ChangeHistoryPanel, type HistoryEvent, PageHeader, KpiCard, Button } from '@solto/ui'
import { formatCurrency } from '@solto/shared'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  getPriceListItems,
  upsertPriceListItem,
  deletePriceListItem,
  getPriceHistory,
} from '@/actions/master-data'
import type { PriceListItemRow } from '@/actions/master-data'
import { PriceRegisterModal } from '@/components/master/price-register-modal'

const SOURCE_BADGE: Record<string, string> = {
  NEW: 'badge-blue',
  ML: 'badge-cyan',
  CARRY_OVER: 'badge-purple',
  SURCHARGE: 'badge-orange',
}
const SOURCE_LABEL: Record<string, string> = {
  NEW: 'New',
  ML: 'ML',
  CARRY_OVER: 'Carry-over',
  SURCHARGE: 'Surcharge',
}

export default function MasterPricesPage() {
  const t = useT('master_prices')
  const qc = useQueryClient()

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expired'>('active')
  const [sourceFilter, setSourceFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [registerOpen, setRegisterOpen] = useState(false)
  const [historyTarget, setHistoryTarget] = useState<PriceListItemRow | null>(null)

  // ──── 데이터 조회 ────
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['price-list-items', { statusFilter, sourceFilter, typeFilter }],
    queryFn: async () => {
      const res = await getPriceListItems({
        status: statusFilter,
        price_source: sourceFilter === 'all' ? undefined : sourceFilter,
        price_list_type: typeFilter === 'all' ? undefined : typeFilter,
        pageSize: 500,
      })
      if (!res.success) throw new Error(res.error.message)
      return res.data
    },
  })

  const items: PriceListItemRow[] = data?.items ?? []

  // ──── KPI ────
  const kpi = useMemo(() => {
    const active = items.filter((p) => p.is_active)
    const sellingActive = active.filter((p) => p.price_list_type === 'SELLING')
    const buyingActive = active.filter((p) => p.price_list_type === 'BUYING')
    return {
      total: items.length,
      active: active.length,
      expired: items.length - active.length,
      avgSelling:
        sellingActive.length > 0
          ? sellingActive.reduce((s, p) => s + p.price, 0) / sellingActive.length
          : 0,
      avgBuying:
        buyingActive.length > 0
          ? buyingActive.reduce((s, p) => s + p.price, 0) / buyingActive.length
          : 0,
    }
  }, [items])

  // ──── 인라인 편집 ────
  const editMutation = useMutation({
    mutationFn: async (input: { row: PriceListItemRow; columnKey: string; newValue: unknown }) => {
      const { row, columnKey, newValue } = input
      const payload = {
        pli_id: row.pli_id,
        price_list_id: row.price_list_id,
        item_id: row.item_id,
        bp_id: row.bp_id,
        destination_country: row.destination_country,
        incoterm: row.incoterm,
        price: columnKey === 'price' ? Number(newValue) : row.price,
        min_qty: columnKey === 'min_qty' ? (newValue == null ? null : Number(newValue)) : row.min_qty,
        price_source: row.price_source as 'NEW' | 'ML' | 'CARRY_OVER' | 'SURCHARGE',
      }
      const res = await upsertPriceListItem(payload)
      if (!res.success) throw new Error(res.error.message)
      return res.data
    },
    onSuccess: () => {
      toast.success(t('updated', 'Updated'))
      qc.invalidateQueries({ queryKey: ['price-list-items'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  // ──── 삭제 ────
  const deleteMutation = useMutation({
    mutationFn: async (pli_id: number) => {
      const res = await deletePriceListItem({ pli_id })
      if (!res.success) throw new Error(res.error.message)
    },
    onSuccess: () => {
      toast.success(t('deleted', 'Deleted'))
      qc.invalidateQueries({ queryKey: ['price-list-items'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  // ──── 변경 이력 ────
  const [historyEvents, setHistoryEvents] = useState<HistoryEvent[] | null>(null)
  async function openHistory(row: PriceListItemRow) {
    setHistoryTarget(row)
    setHistoryEvents(null)
    const res = await getPriceHistory({ pli_id: row.pli_id, limit: 50 })
    if (!res.success) {
      toast.error(res.error.message)
      return
    }
    const events: HistoryEvent[] = res.data.map((r) => {
      const cf = (r.changed_fields ?? {}) as {
        before?: Record<string, unknown>
        after?: Record<string, unknown>
      }
      const changes: { field: string; from?: unknown; to?: unknown }[] = []
      if (cf.before && cf.after) {
        for (const k of Object.keys(cf.after)) {
          if (cf.before[k] !== cf.after[k]) {
            changes.push({ field: k, from: cf.before[k], to: cf.after[k] })
          }
        }
      }
      return {
        id: String(r.id),
        timestamp: r.created_at ?? new Date().toISOString(),
        actorName: r.user_id ?? 'System',
        eventType: r.action,
        description: `${r.action} on price_list_items`,
        changes,
      }
    })
    setHistoryEvents(events)
  }

  // ──── 컬럼 정의 ────
  const columns: ErpColumnDef<PriceListItemRow>[] = [
    {
      id: 'item_name',
      accessorKey: 'item_name',
      header: t('col_item', 'Item'),
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.item_name ?? '-'}</p>
          <p className="text-xs text-muted-foreground font-mono">{row.original.item_id}</p>
        </div>
      ),
      meta: { label: t('col_item', 'Item'), sticky: 'left', width: '220px' },
    },
    {
      id: 'sp_name',
      accessorKey: 'sp_name',
      header: t('col_sp', 'SP'),
      cell: ({ row }) =>
        row.original.sp_name ? (
          <div>
            <p className="text-sm">{row.original.sp_name}</p>
            <p className="text-xs text-muted-foreground font-mono">{row.original.bp_id}</p>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground italic">{t('default_all', 'All SP (default)')}</span>
        ),
      meta: { label: t('col_sp', 'SP'), width: '180px' },
    },
    {
      id: 'price_list_type',
      accessorKey: 'price_list_type',
      header: t('col_type', 'Type'),
      cell: ({ getValue }) => (
        <span className="badge-status bg-muted">{String(getValue() ?? '-')}</span>
      ),
      meta: { label: t('col_type', 'Type'), align: 'center', width: '100px' },
    },
    {
      id: 'price_source',
      accessorKey: 'price_source',
      header: t('col_source', 'Source'),
      cell: ({ getValue }) => {
        const k = (getValue() as string) ?? 'NEW'
        return (
          <span className={`badge-status ${SOURCE_BADGE[k]}`}>
            {t(`source_${k.toLowerCase()}`, SOURCE_LABEL[k] ?? k)}
          </span>
        )
      },
      meta: { label: t('col_source', 'Source'), align: 'center', width: '100px' },
    },
    {
      id: 'incoterm',
      accessorKey: 'incoterm',
      header: t('col_incoterm', 'Incoterm'),
      cell: ({ getValue }) => (
        <span className="text-xs cell-mono">{(getValue() as string | null) ?? '-'}</span>
      ),
      meta: { label: t('col_incoterm', 'Incoterm'), align: 'center', width: '90px' },
    },
    {
      id: 'destination_country',
      accessorKey: 'destination_country',
      header: t('col_destination', 'Destination'),
      cell: ({ getValue }) => (
        <span className="text-xs cell-mono">{(getValue() as string | null) ?? '-'}</span>
      ),
      meta: { label: t('col_destination', 'Destination'), align: 'center', width: '110px' },
    },
    {
      id: 'min_qty',
      accessorKey: 'min_qty',
      header: t('col_min_qty', 'Min Qty (m)'),
      cell: ({ getValue }) => {
        const v = getValue() as number | null
        return <span className="cell-mono">{v == null ? '-' : v.toLocaleString()}</span>
      },
      meta: { label: t('col_min_qty', 'Min Qty (m)'), align: 'right', editable: true, editType: 'number', width: '100px' },
    },
    {
      id: 'price',
      accessorKey: 'price',
      header: t('col_price', 'Price'),
      cell: ({ row }) => (
        <span className="cell-mono font-medium">
          {formatCurrency(row.original.price, (row.original.currency ?? 'USD') as 'USD' | 'KRW')}
        </span>
      ),
      meta: { label: t('col_price', 'Price'), align: 'right', editable: true, editType: 'number', width: '120px' },
    },
    {
      id: 'currency',
      accessorKey: 'currency',
      header: t('col_currency', 'Cur'),
      cell: ({ getValue }) => <span className="text-xs">{(getValue() as string | null) ?? '-'}</span>,
      meta: { label: t('col_currency', 'Cur'), align: 'center', width: '60px' },
    },
    {
      id: 'validity',
      header: t('col_validity', 'Validity'),
      cell: ({ row }) => (
        <span className="text-xs">
          <span className="font-mono">{row.original.valid_from ?? '-'}</span>
          <span className="text-muted-foreground"> ~ </span>
          <span className="font-mono">{row.original.valid_to ?? t('current', 'now')}</span>
        </span>
      ),
      meta: { label: t('col_validity', 'Validity'), align: 'center', width: '180px' },
    },
    {
      id: 'is_active',
      accessorKey: 'is_active',
      header: t('col_status', 'Status'),
      cell: ({ getValue }) => (
        <span className={`badge-status ${getValue() ? 'badge-green' : 'bg-gray-100 text-gray-500'}`}>
          {getValue() ? t('status_active', 'Active') : t('status_expired', 'Expired')}
        </span>
      ),
      meta: { label: t('col_status', 'Status'), align: 'center', width: '90px' },
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('title', 'Unit Prices')}
        actions={
          <Button onClick={() => setRegisterOpen(true)}>
            {t('register', '+ Register price')}
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-5">
        <KpiCard label={t('kpi_total', 'Total')} value={kpi.total.toLocaleString()} />
        <KpiCard label={t('kpi_active', 'Active')} value={kpi.active.toLocaleString()} tone="success" />
        <KpiCard label={t('kpi_expired', 'Expired')} value={kpi.expired.toLocaleString()} />
        <KpiCard label={t('kpi_avg_selling', 'Avg Selling')} value={kpi.avgSelling.toFixed(2)} tone="info" />
        <KpiCard label={t('kpi_avg_buying', 'Avg Buying')} value={kpi.avgBuying.toFixed(2)} tone="warning" />
      </div>

      <ErpDataTable
                isLoading={isLoading}
        data={items}
        columns={columns}
        getRowId={(p) => String(p.pli_id)}
        pagination={{ pageSize: 100 }}
        enableKeyboardNav
        enableCellCopy
        enableExcelExport
        excelFilename="prices"
        urlSync
        onCellEdit={async (row, columnKey, newValue) => {
          await editMutation.mutateAsync({ row, columnKey, newValue })
        }}
        contextMenu={[
          {
            label: t('view_history', 'View change history'),
            onClick: (rows) => rows[0] && openHistory(rows[0]),
          },
          { divider: true },
          {
            label: t('delete', 'Delete'),
            onClick: (rows) => {
              if (!rows[0]) return
              if (confirm(t('confirm_delete', 'Delete this price entry?'))) {
                deleteMutation.mutate(rows[0].pli_id)
              }
            },
          },
        ]}
        headerActions={
          <>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'expired')}
              className="erp-select"
            >
              <option value="active">{t('filter_active', 'Active')}</option>
              <option value="expired">{t('filter_expired', 'Expired')}</option>
              <option value="all">{t('filter_all', 'All')}</option>
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="erp-select"
            >
              <option value="all">{t('filter_type', 'All types')}</option>
              <option value="SELLING">SELLING</option>
              <option value="BUYING">BUYING</option>
              <option value="FACTORY">FACTORY</option>
              <option value="FOB">FOB</option>
              <option value="CNF_SEA">CNF (Sea)</option>
              <option value="CNF_AIR">CNF (Air)</option>
              <option value="EXW">EXW</option>
              <option value="FDS">FDS</option>
            </select>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="erp-select"
            >
              <option value="all">{t('filter_source', 'All sources')}</option>
              {Object.keys(SOURCE_LABEL).map((s) => (
                <option key={s} value={s}>
                  {t(`source_${s.toLowerCase()}`, SOURCE_LABEL[s])}
                </option>
              ))}
            </select>
          </>
        }
        searchPlaceholder={t('search_placeholder', 'Search by item / SP / code')}
        footerExtra={
          <p className="text-xs text-muted-foreground">
            {isLoading || isFetching ? t('loading', 'Loading...') : t('footer_note', 'Multi-dimensional unit prices: item × SP × destination × incoterm × source × min-qty.')}
          </p>
        }
      />

      <PriceRegisterModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onSaved={() => {
          qc.invalidateQueries({ queryKey: ['price-list-items'] })
          setRegisterOpen(false)
        }}
      />

      <ChangeHistoryPanel
        open={!!historyTarget}
        onClose={() => {
          setHistoryTarget(null)
          setHistoryEvents(null)
        }}
        title={historyTarget?.item_name ?? ''}
        subtitle={`${historyTarget?.sp_name ?? '-'} · ${historyTarget?.price_source ?? ''}`}
        events={historyEvents}
        emptyMessage={t('history_empty', 'No change history.')}
      />
    </div>
  )
}
