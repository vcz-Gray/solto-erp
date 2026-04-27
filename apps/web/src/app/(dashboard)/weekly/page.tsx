'use client'

/**
 * 통합 위클리 — D09 Screen 03 + D10 §32 ErpDataTable 표준 적용
 *
 * - 가상 스크롤 (18,000행 대응)
 * - 좌측 sticky 5컬럼 (상태/브랜드/SP/아이템/컬러)
 * - 컬럼 가시성 토글 (B~F 그룹)
 * - 우클릭 컨텍스트 메뉴 (PI 생성, STPO 생성, 변경 이력 등)
 * - 벌크 액션 (선택 시 PI/STPO/Allocation)
 */

import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import {
  ErpDataTable,
  type ErpColumnDef,
  type ContextMenuEntry,
  type BulkAction,
  ChangeHistoryPanel,
  type HistoryEvent,
} from '@solto/ui'
import { MOCK_SALES_ORDERS, type MockSalesOrder } from '@/lib/mock-data'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'
import { FileText, Edit, Receipt, Factory, Ship, History, Search, Download } from 'lucide-react'

const STATUS_ICONS: Record<string, string> = {
  DRAFT: '⚪',
  CONFIRMED: '🔵',
  IN_PRODUCTION: '🟡',
  READY_TO_SHIP: '🟠',
  PARTIALLY_SHIPPED: '🟠',
  SHIPPED: '🟢',
  CLOSED: '🟢',
  CANCELLED: '🔴',
}
const STATUS_KEYS: Record<string, string> = {
  DRAFT: 'status_draft',
  CONFIRMED: 'status_confirmed',
  IN_PRODUCTION: 'status_in_production',
  READY_TO_SHIP: 'status_ready_to_ship',
  PARTIALLY_SHIPPED: 'status_partially_shipped',
  SHIPPED: 'status_shipped',
  CLOSED: 'status_closed',
  CANCELLED: 'status_cancelled',
}
const BRAND_COLORS: Record<string, string> = {
  MK: 'badge-blue',
  COACH: 'badge-purple',
  KS: 'badge-pink',
  DOMESTIC: 'badge-gray',
}
const VIEW_TABS = [
  { key: 'all', labelKey: 'view_all' },
  { key: 'MK', labelKey: 'view_mk' },
  { key: 'COACH', labelKey: 'view_coach' },
  { key: 'KS', labelKey: 'view_ks' },
  { key: 'DOMESTIC', labelKey: 'view_domestic' },
  { key: 'ml', labelKey: 'view_ml' },
  { key: 'unassigned', labelKey: 'view_unassigned' },
  { key: 'shipping_soon', labelKey: 'view_shipping_soon' },
] as const

function getCurrency(o: MockSalesOrder): string {
  return o.brand === 'DOMESTIC' ? 'KRW' : 'USD'
}

export default function WeeklyPage() {
  const t = useTranslations('weekly')

  const [viewTab, setViewTab] = useState<string>('all')
  const [historyOrder, setHistoryOrder] = useState<MockSalesOrder | null>(null)
  const [historyEvents, setHistoryEvents] = useState<HistoryEvent[] | null>(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [seasonFilter, setSeasonFilter] = useState('all')
  const [factoryFilter, setFactoryFilter] = useState('all')
  const [spFilter, setSpFilter] = useState('all')

  const seasons = useMemo(
    () => ['all', ...new Set(MOCK_SALES_ORDERS.map((o) => o.season).filter(Boolean) as string[])],
    [],
  )
  const factories = useMemo(
    () => ['all', ...new Set(MOCK_SALES_ORDERS.map((o) => o.factory_name).filter(Boolean))],
    [],
  )
  const sps = useMemo(() => ['all', ...new Set(MOCK_SALES_ORDERS.map((o) => o.sp_name))], [])

  const filteredOrders = useMemo(() => {
    return MOCK_SALES_ORDERS.filter((o) => {
      if (viewTab === 'ml' && !o.ml_flag) return false
      if (viewTab === 'unassigned' && o.factory_name) return false
      if (viewTab === 'shipping_soon' && !['READY_TO_SHIP', 'IN_PRODUCTION'].includes(o.status)) return false
      if (['MK', 'COACH', 'KS', 'DOMESTIC'].includes(viewTab) && o.brand !== viewTab) return false
      if (statusFilter !== 'all' && o.status !== statusFilter) return false
      if (seasonFilter !== 'all' && o.season !== seasonFilter) return false
      if (factoryFilter !== 'all' && o.factory_name !== factoryFilter) return false
      if (spFilter !== 'all' && o.sp_name !== spFilter) return false
      return true
    })
  }, [viewTab, statusFilter, seasonFilter, factoryFilter, spFilter])

  const aggregates = useMemo(() => {
    return {
      count: filteredOrders.length,
      totalQty: filteredOrders.reduce((s, o) => s + o.order_qty_m, 0),
      totalSelling: filteredOrders.reduce((s, o) => s + (o.selling_price ?? 0) * o.order_qty_m, 0),
      totalBuying: filteredOrders.reduce((s, o) => s + (o.buying_price ?? 0) * o.order_qty_m, 0),
    }
  }, [filteredOrders])
  const marginPct =
    aggregates.totalSelling > 0
      ? (1 - aggregates.totalBuying / aggregates.totalSelling) * 100
      : 0

  // ── 컬럼 정의 (D08 38필드 — 좌측 5개 sticky, 나머지 일반) ──
  const columns = useMemo<ErpColumnDef<MockSalesOrder>[]>(
    () => [
      {
        id: 'status',
        accessorKey: 'status',
        header: t('col_status'),
        cell: ({ row }) => (
          <span title={STATUS_KEYS[row.original.status] ? t(STATUS_KEYS[row.original.status]!) : row.original.status}>
            {STATUS_ICONS[row.original.status] ?? '⚪'}
          </span>
        ),
        meta: { label: t('col_status'), sticky: 'left', width: '50px', align: 'center' },
      },
      {
        id: 'brand',
        accessorKey: 'brand',
        header: t('col_brand'),
        cell: ({ row }) => (
          <span className={`badge-status font-medium ${BRAND_COLORS[row.original.brand] ?? 'bg-gray-100'}`}>
            {row.original.brand}
          </span>
        ),
        meta: { label: t('col_brand'), sticky: 'left', width: '80px' },
      },
      {
        id: 'sp_name',
        accessorKey: 'sp_name',
        header: t('col_sp'),
        cell: ({ row }) => <span className="font-medium">{row.original.sp_name}</span>,
        meta: { label: t('col_sp'), sticky: 'left', width: '140px' },
      },
      {
        id: 'item_name',
        accessorKey: 'item_name',
        header: t('col_item'),
        meta: { label: t('col_item'), sticky: 'left', width: '180px' },
      },
      {
        id: 'color',
        accessorKey: 'color',
        header: t('col_color'),
        cell: ({ row }) => {
          const o = row.original
          return (
            <span className="inline-flex items-center gap-1 text-xs">
              {o.color}
              {o.color_validity && (
                <span
                  title={
                    o.color_validity === 'CONFIRMED' ? t('color_valid_confirmed') :
                    o.color_validity === 'EXPIRING' ? t('color_valid_expiring') :
                    o.color_validity === 'EXPIRED' ? t('color_valid_expired') :
                    t('color_valid_unconfirmed')
                  }
                >
                  {o.color_validity === 'CONFIRMED' ? '🟢' :
                   o.color_validity === 'EXPIRING' ? '🟡' :
                   o.color_validity === 'EXPIRED' ? '🔴' : '⚪'}
                </span>
              )}
            </span>
          )
        },
        meta: { label: t('col_color'), sticky: 'left', width: '120px' },
      },
      {
        id: 'po_number',
        accessorKey: 'po_number',
        header: t('col_po'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.po_number.length > 20
              ? row.original.po_number.slice(0, 20) + '…'
              : row.original.po_number}
          </span>
        ),
        meta: { label: t('col_po') },
      },
      {
        id: 'division',
        accessorKey: 'division',
        header: t('col_division'),
        cell: ({ row }) =>
          row.original.division ? (
            <span className="text-xs">{row.original.division}</span>
          ) : (
            <span className="text-muted-foreground text-xs">-</span>
          ),
        meta: { label: t('col_division'), width: '80px' },
      },
      {
        id: 'order_qty_m',
        accessorKey: 'order_qty_m',
        header: t('col_qty_m'),
        cell: ({ getValue }) => <span className="font-mono">{formatNumber(Number(getValue()))}</span>,
        meta: { label: t('col_qty_m'), align: 'right' },
      },
      {
        id: 'shipped_open',
        header: t('col_shipped_open'),
        cell: ({ row }) => {
          const o = row.original
          return (
            <span className="font-mono text-xs">
              <span className={o.shipped_qty_m > 0 ? 'text-emerald-600' : 'text-muted-foreground'}>
                {formatNumber(o.shipped_qty_m)}
              </span>
              <span className="text-muted-foreground mx-0.5">/</span>
              <span className={o.open_qty_m > 0 ? 'text-orange-600 font-semibold' : 'text-muted-foreground'}>
                {formatNumber(o.open_qty_m)}
              </span>
            </span>
          )
        },
        meta: { label: t('col_shipped_open'), align: 'right' },
      },
      {
        id: 'selling_price',
        accessorKey: 'selling_price',
        header: t('col_selling'),
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1 font-mono text-xs">
            {formatCurrency(row.original.selling_price, getCurrency(row.original))}
            {row.original.price_source && row.original.price_source !== 'NEW' && (
              <span
                className={`badge-status text-[10px] ${
                  row.original.price_source === 'ML' ? 'badge-blue' :
                  row.original.price_source === 'SURCHARGE' ? 'badge-orange' : 'badge-gray'
                }`}
                title={row.original.price_source}
              >
                {row.original.price_source}
              </span>
            )}
          </span>
        ),
        meta: { label: t('col_selling'), align: 'right' },
      },
      {
        id: 'buying_price',
        accessorKey: 'buying_price',
        header: t('col_buying'),
        cell: ({ row }) => (
          <span className="font-mono">
            {formatCurrency(row.original.buying_price, getCurrency(row.original))}
          </span>
        ),
        meta: { label: t('col_buying'), align: 'right' },
      },
      {
        id: 'confirmed_xmill',
        accessorKey: 'confirmed_xmill',
        header: t('col_factory_due'),
        cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
        meta: { label: t('col_factory_due'), editable: true, editType: 'date' },
      },
      {
        id: 'sp_request_date',
        accessorKey: 'sp_request_date',
        header: t('col_sp_due'),
        cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
        meta: { label: t('col_sp_due'), editable: true, editType: 'date' },
      },
      {
        id: 'factory_name',
        accessorKey: 'factory_name',
        header: t('col_factory'),
        cell: ({ row }) =>
          row.original.factory_name ? (
            <span>{row.original.factory_name}</span>
          ) : (
            <span className="text-red-500 text-xs font-medium">{t('unassigned_label')}</span>
          ),
        meta: { label: t('col_factory') },
      },
      {
        id: 'ship_to_destination',
        accessorKey: 'ship_to_destination',
        header: t('col_destination'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
        meta: { label: t('col_destination') },
      },
      {
        id: 'ship_mode',
        accessorKey: 'ship_mode',
        header: t('col_ship_mode'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
        meta: { label: t('col_ship_mode'), width: '70px' },
      },
      {
        id: 'pi_issued',
        accessorKey: 'pi_issued',
        header: t('col_pi'),
        cell: ({ getValue }) =>
          getValue() ? <span>✅</span> : <span className="text-muted-foreground">-</span>,
        meta: { label: t('col_pi'), width: '50px', align: 'center' },
      },
      // 숨김 (기본)
      {
        id: 'invoice_number',
        accessorKey: 'invoice_number',
        header: t('col_inv'),
        cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue() ?? '-')}</span>,
        meta: { label: t('col_inv') },
      },
      {
        id: 'stpo_number',
        accessorKey: 'stpo_number',
        header: t('col_stpo'),
        cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue() ?? '-')}</span>,
        meta: { label: t('col_stpo') },
      },
      {
        id: 'ml_flag',
        accessorKey: 'ml_flag',
        header: t('col_ml'),
        cell: ({ getValue }) =>
          getValue() ? <span className="text-blue-600">✅</span> : <span className="text-muted-foreground">-</span>,
        meta: { label: t('col_ml'), width: '50px', align: 'center' },
      },
      {
        id: 'bs_reflected',
        accessorKey: 'bs_reflected',
        header: t('col_bs'),
        cell: ({ getValue }) =>
          getValue() ? <span>✅</span> : <span className="text-muted-foreground">-</span>,
        meta: { label: t('col_bs'), width: '50px', align: 'center' },
      },
      {
        id: 'season',
        accessorKey: 'season',
        header: t('col_season'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue() ?? '-')}</span>,
        meta: { label: t('col_season') },
      },
      {
        id: 'order_type',
        accessorKey: 'order_type',
        header: t('col_order_type'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
        meta: { label: t('col_order_type') },
      },
      {
        id: 'physical_test',
        accessorKey: 'physical_test',
        header: t('col_physical_test'),
        cell: ({ getValue }) => {
          const v = getValue() as string | null
          if (!v) return <span className="text-muted-foreground text-xs">-</span>
          return (
            <span
              className={`text-xs font-medium ${
                v === 'PASS' ? 'text-green-600' : v === 'FAIL' ? 'text-red-600' : 'text-yellow-600'
              }`}
            >
              {v}
            </span>
          )
        },
        meta: { label: t('col_physical_test'), align: 'center' },
      },
      {
        id: 'chemical_test',
        accessorKey: 'chemical_test',
        header: t('col_chemical_test'),
        cell: ({ getValue }) => {
          const v = getValue() as string | null
          if (!v) return <span className="text-muted-foreground text-xs">-</span>
          return (
            <span
              className={`text-xs font-medium ${
                v === 'PASS' ? 'text-green-600' : v === 'FAIL' ? 'text-red-600' : 'text-yellow-600'
              }`}
            >
              {v}
            </span>
          )
        },
        meta: { label: t('col_chemical_test'), align: 'center' },
      },
    ],
    [t],
  )

  // 기본 표시 컬럼 (메모된 visibility state로 시작)
  const defaultVisibility = useMemo(
    () => ({
      invoice_number: false,
      stpo_number: false,
      ml_flag: false,
      bs_reflected: false,
      season: false,
      order_type: false,
      physical_test: false,
      chemical_test: false,
    }),
    [],
  )
  // table component handles visibility internally; we won't toggle here
  void defaultVisibility

  // ── 우클릭 컨텍스트 메뉴 ──
  const contextMenu: ContextMenuEntry<MockSalesOrder>[] = [
    { label: t('view_detail'), icon: FileText, onClick: () => {} },
    { label: t('edit_inline'), icon: Edit, onClick: () => {} },
    { divider: true },
    { label: t('create_pi'), icon: Receipt, shortcut: '⌘P', onClick: () => {} },
    { label: t('create_stpo'), icon: Factory, shortcut: '⌘S', onClick: () => {} },
    { label: t('register_shipment'), icon: Ship, shortcut: '⌘H', onClick: () => {} },
    { divider: true },
    {
      label: t('view_history'),
      icon: History,
      onClick: (rows) => {
        const o = rows[0]
        if (!o) return
        setHistoryOrder(o)
        setHistoryEvents(null)
        // Mock: 실제로는 order_events 또는 audit_log 조회
        setTimeout(() => {
          setHistoryEvents([
            {
              id: 'e1',
              timestamp: '2026-04-20T10:23:00Z',
              actorName: 'Stanley',
              actorRole: 'mk_order',
              eventType: 'CREATED',
              description: 'Order created from PO',
            },
            {
              id: 'e2',
              timestamp: '2026-04-22T14:05:00Z',
              actorName: 'Eddy',
              actorRole: 'mk_order',
              eventType: 'STATUS_CHANGED',
              description: 'Status updated',
              changes: [{ field: 'status', from: 'DRAFT', to: 'CONFIRMED' }],
            },
            {
              id: 'e3',
              timestamp: '2026-04-25T09:11:00Z',
              actorName: 'James',
              actorRole: 'mk_dev',
              eventType: 'EDITED',
              description: 'Factory due date updated',
              changes: [{ field: 'confirmed_xmill', from: '2026-05-10', to: '2026-05-15' }],
            },
          ])
        }, 300)
      },
    },
    { label: t('view_same_sp'), icon: Search, onClick: () => {} },
    { label: t('export_excel'), icon: Download, onClick: () => {} },
  ]

  // ── 벌크 액션 ──
  const bulkActions: BulkAction<MockSalesOrder>[] = [
    { label: t('create_pi'), icon: Receipt, onClick: () => {} },
    { label: t('create_stpo'), icon: Factory, onClick: () => {} },
    { label: t('send_allocation'), icon: Ship, onClick: () => {} },
  ]

  return (
    <div className="flex flex-col h-full p-6 gap-3">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
      </div>

      {/* 뷰 탭 */}
      <div className="flex gap-1 flex-wrap">
        {VIEW_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setViewTab(tab.key)}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              viewTab === tab.key
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

      {/* 필터 바 — ErpDataTable headerActions로 통합 */}
      <ErpDataTable
        data={filteredOrders}
        columns={columns}
        getRowId={(o) => o.order_id}
        pagination="virtual"
        rowHeight={36}
        enableRowSelection
        contextMenu={contextMenu}
        bulkActions={bulkActions}
        enableKeyboardNav
        urlSync
        enableColumnResize
        enableColumnReorder
        enableCellCopy
        enableExcelExport
        excelFilename="weekly"
        onCellEdit={async (row, columnKey, newValue) => {
          // TODO: DB 연결 시 updateOrder 액션 호출
          console.log('Weekly cell edit (mock):', { order_id: (row as MockSalesOrder).order_id, columnKey, newValue })
        }}
        searchPlaceholder={t('search_placeholder')}
        headerActions={
          <>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="erp-select"
            >
              <option value="all">{t('filter_status')}</option>
              {Object.keys(STATUS_KEYS).map((s) => (
                <option key={s} value={s}>{t(STATUS_KEYS[s]!)}</option>
              ))}
            </select>
            <select
              value={seasonFilter}
              onChange={(e) => setSeasonFilter(e.target.value)}
              className="erp-select"
            >
              {seasons.map((s) => (
                <option key={s} value={s}>{s === 'all' ? t('filter_season') : s}</option>
              ))}
            </select>
            <select
              value={factoryFilter}
              onChange={(e) => setFactoryFilter(e.target.value)}
              className="erp-select"
            >
              {factories.map((f) => (
                <option key={f} value={f}>{f === 'all' ? t('filter_factory') : f}</option>
              ))}
            </select>
            <select
              value={spFilter}
              onChange={(e) => setSpFilter(e.target.value)}
              className="erp-select"
            >
              {sps.map((s) => (
                <option key={s} value={s}>{s === 'all' ? 'SP' : s}</option>
              ))}
            </select>
          </>
        }
        labels={{
          search: t('search_placeholder'),
          columns: t('columns_btn'),
          selected: (n) => t('summary_selected', { n }),
          rowCount: (n) => t('summary_results', { n }),
          empty: t('no_results'),
        }}
        footerExtra={
          <div className="flex items-center gap-4 text-xs flex-wrap rounded-lg border bg-card p-2 px-3">
            <span>
              {t('summary_qty')}: <strong>{formatNumber(aggregates.totalQty)}m</strong>
            </span>
            <span>
              {t('summary_revenue')}:{' '}
              <strong>{formatCurrency(aggregates.totalSelling, 'USD')}</strong>
            </span>
            <span>
              {t('summary_buying')}:{' '}
              <strong>{formatCurrency(aggregates.totalBuying, 'USD')}</strong>
            </span>
            <span>
              {t('summary_margin')}:{' '}
              <strong className={marginPct > 0 ? 'text-green-600' : 'text-red-600'}>
                {marginPct.toFixed(1)}%
              </strong>
            </span>
          </div>
        }
      />

      <ChangeHistoryPanel
        open={!!historyOrder}
        onClose={() => setHistoryOrder(null)}
        title={historyOrder?.po_number ?? ''}
        subtitle={historyOrder ? `${historyOrder.sp_name} · ${historyOrder.item_name}` : undefined}
        events={historyEvents}
        emptyMessage={t('no_results')}
      />
    </div>
  )
}
