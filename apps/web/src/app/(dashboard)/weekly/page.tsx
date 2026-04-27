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
import { useT } from '@/i18n/use-t';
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
  const t = useT('weekly')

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
        header: t('col_status', 'Status'),
        cell: ({ row }) => (
          <span title={STATUS_KEYS[row.original.status] ? t(STATUS_KEYS[row.original.status]!) : row.original.status}>
            {STATUS_ICONS[row.original.status] ?? '⚪'}
          </span>
        ),
        meta: { label: t('col_status', 'Status'), sticky: 'left', width: '50px', align: 'center' },
      },
      {
        id: 'brand',
        accessorKey: 'brand',
        header: t('col_brand', 'Brand'),
        cell: ({ row }) => (
          <span className={`badge-status font-medium ${BRAND_COLORS[row.original.brand] ?? 'bg-gray-100'}`}>
            {row.original.brand}
          </span>
        ),
        meta: { label: t('col_brand', 'Brand'), sticky: 'left', width: '80px' },
      },
      {
        id: 'sp_name',
        accessorKey: 'sp_name',
        header: t('col_sp', 'SP'),
        cell: ({ row }) => <span className="font-medium">{row.original.sp_name}</span>,
        meta: { label: t('col_sp', 'SP'), sticky: 'left', width: '140px' },
      },
      {
        id: 'item_name',
        accessorKey: 'item_name',
        header: t('col_item', 'Item'),
        meta: { label: t('col_item', 'Item'), sticky: 'left', width: '180px' },
      },
      {
        id: 'color',
        accessorKey: 'color',
        header: t('col_color', 'Color'),
        cell: ({ row }) => {
          const o = row.original
          return (
            <span className="inline-flex items-center gap-1 text-xs">
              {o.color}
              {o.color_validity && (
                <span
                  title={
                    o.color_validity === 'CONFIRMED' ? t('color_valid_confirmed', 'Valid') :
                    o.color_validity === 'EXPIRING' ? t('color_valid_expiring', 'Expiring') :
                    o.color_validity === 'EXPIRED' ? t('color_valid_expired', 'Expired') :
                    t('color_valid_unconfirmed', 'Unconfirmed')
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
        meta: { label: t('col_color', 'Color'), sticky: 'left', width: '120px' },
      },
      {
        id: 'po_number',
        accessorKey: 'po_number',
        header: t('col_po', 'PO #'),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.po_number.length > 20
              ? row.original.po_number.slice(0, 20) + '…'
              : row.original.po_number}
          </span>
        ),
        meta: { label: t('col_po', 'PO #') },
      },
      {
        id: 'division',
        accessorKey: 'division',
        header: t('col_division', 'Division'),
        cell: ({ row }) =>
          row.original.division ? (
            <span className="text-xs">{row.original.division}</span>
          ) : (
            <span className="text-muted-foreground text-xs">-</span>
          ),
        meta: { label: t('col_division', 'Division'), width: '80px' },
      },
      {
        id: 'order_qty_m',
        accessorKey: 'order_qty_m',
        header: t('col_qty_m', 'Qty (m)'),
        cell: ({ getValue }) => <span className="font-mono">{formatNumber(Number(getValue()))}</span>,
        meta: { label: t('col_qty_m', 'Qty (m)'), align: 'right' },
      },
      {
        id: 'shipped_open',
        header: t('col_shipped_open', 'Shipped/Open'),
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
        meta: { label: t('col_shipped_open', 'Shipped/Open'), align: 'right' },
      },
      {
        id: 'selling_price',
        accessorKey: 'selling_price',
        header: t('col_selling', 'Selling'),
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
        meta: { label: t('col_selling', 'Selling'), align: 'right' },
      },
      {
        id: 'buying_price',
        accessorKey: 'buying_price',
        header: t('col_buying', 'Buying'),
        cell: ({ row }) => (
          <span className="font-mono">
            {formatCurrency(row.original.buying_price, getCurrency(row.original))}
          </span>
        ),
        meta: { label: t('col_buying', 'Buying'), align: 'right' },
      },
      {
        id: 'confirmed_xmill',
        accessorKey: 'confirmed_xmill',
        header: t('col_factory_due', 'Factory due'),
        cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
        meta: { label: t('col_factory_due', 'Factory due'), editable: true, editType: 'date' },
      },
      {
        id: 'sp_request_date',
        accessorKey: 'sp_request_date',
        header: t('col_sp_due', 'SP due'),
        cell: ({ getValue }) => <span className="text-xs">{formatDate(String(getValue()))}</span>,
        meta: { label: t('col_sp_due', 'SP due'), editable: true, editType: 'date' },
      },
      {
        id: 'factory_name',
        accessorKey: 'factory_name',
        header: t('col_factory', 'Factory'),
        cell: ({ row }) =>
          row.original.factory_name ? (
            <span>{row.original.factory_name}</span>
          ) : (
            <span className="text-red-500 text-xs font-medium">{t('unassigned_label', 'Unassigned')}</span>
          ),
        meta: { label: t('col_factory', 'Factory') },
      },
      {
        id: 'ship_to_destination',
        accessorKey: 'ship_to_destination',
        header: t('col_destination', 'Destination'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
        meta: { label: t('col_destination', 'Destination') },
      },
      {
        id: 'ship_mode',
        accessorKey: 'ship_mode',
        header: t('col_ship_mode', 'Mode'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
        meta: { label: t('col_ship_mode', 'Mode'), width: '70px' },
      },
      {
        id: 'pi_issued',
        accessorKey: 'pi_issued',
        header: t('col_pi', 'PI'),
        cell: ({ getValue }) =>
          getValue() ? <span>✅</span> : <span className="text-muted-foreground">-</span>,
        meta: { label: t('col_pi', 'PI'), width: '50px', align: 'center' },
      },
      // 숨김 (기본)
      {
        id: 'invoice_number',
        accessorKey: 'invoice_number',
        header: t('col_inv', 'INV #'),
        cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue() ?? '-')}</span>,
        meta: { label: t('col_inv', 'INV #') },
      },
      {
        id: 'stpo_number',
        accessorKey: 'stpo_number',
        header: t('col_stpo', 'STPO'),
        cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue() ?? '-')}</span>,
        meta: { label: t('col_stpo', 'STPO') },
      },
      {
        id: 'ml_flag',
        accessorKey: 'ml_flag',
        header: t('col_ml', 'ML'),
        cell: ({ getValue }) =>
          getValue() ? <span className="text-blue-600">✅</span> : <span className="text-muted-foreground">-</span>,
        meta: { label: t('col_ml', 'ML'), width: '50px', align: 'center' },
      },
      {
        id: 'bs_reflected',
        accessorKey: 'bs_reflected',
        header: t('col_bs', 'B&S'),
        cell: ({ getValue }) =>
          getValue() ? <span>✅</span> : <span className="text-muted-foreground">-</span>,
        meta: { label: t('col_bs', 'B&S'), width: '50px', align: 'center' },
      },
      {
        id: 'season',
        accessorKey: 'season',
        header: t('col_season', 'Season'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue() ?? '-')}</span>,
        meta: { label: t('col_season', 'Season') },
      },
      {
        id: 'order_type',
        accessorKey: 'order_type',
        header: t('col_order_type', 'Order type'),
        cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
        meta: { label: t('col_order_type', 'Order type') },
      },
      {
        id: 'physical_test',
        accessorKey: 'physical_test',
        header: t('col_physical_test', 'Physical'),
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
        meta: { label: t('col_physical_test', 'Physical'), align: 'center' },
      },
      {
        id: 'chemical_test',
        accessorKey: 'chemical_test',
        header: t('col_chemical_test', 'Chemical'),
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
        meta: { label: t('col_chemical_test', 'Chemical'), align: 'center' },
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
    { label: t('view_detail', 'View detail'), icon: FileText, onClick: () => {} },
    { label: t('edit_inline', 'Edit'), icon: Edit, onClick: () => {} },
    { divider: true },
    { label: t('create_pi', 'Create PI'), icon: Receipt, shortcut: '⌘P', onClick: () => {} },
    { label: t('create_stpo', 'Create STPO'), icon: Factory, shortcut: '⌘S', onClick: () => {} },
    { label: t('register_shipment', 'Register shipment'), icon: Ship, shortcut: '⌘H', onClick: () => {} },
    { divider: true },
    {
      label: t('view_history', 'Change history'),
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
    { label: t('view_same_sp', 'View all from same SP'), icon: Search, onClick: () => {} },
    { label: t('export_excel', 'Export Excel'), icon: Download, onClick: () => {} },
  ]

  // ── 벌크 액션 ──
  const bulkActions: BulkAction<MockSalesOrder>[] = [
    { label: t('create_pi', 'Create PI'), icon: Receipt, onClick: () => {} },
    { label: t('create_stpo', 'Create STPO'), icon: Factory, onClick: () => {} },
    { label: t('send_allocation', 'Allocation email'), icon: Ship, onClick: () => {} },
  ]

  return (
    <div className="flex flex-col h-full p-6 gap-3">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title', 'Integrated Weekly')}</h1>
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
        searchPlaceholder={t('search_placeholder', 'Search PO/item/SP...')}
        headerActions={
          <>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="erp-select"
            >
              <option value="all">{t('filter_status', 'Status')}</option>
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
                <option key={s} value={s}>{s === 'all' ? t('filter_season', 'Season') : s}</option>
              ))}
            </select>
            <select
              value={factoryFilter}
              onChange={(e) => setFactoryFilter(e.target.value)}
              className="erp-select"
            >
              {factories.map((f) => (
                <option key={f} value={f}>{f === 'all' ? t('filter_factory', 'Factory') : f}</option>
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
          search: t('search_placeholder', 'Search PO/item/SP...'),
          columns: t('columns_btn', 'Columns'),
          selected: (n) => t('summary_selected', '{n} selected', { n }),
          rowCount: (n) => t('summary_results', '{n} results', { n }),
          empty: t('no_results', 'No orders match the filter.'),
        }}
        footerExtra={
          <div className="flex items-center gap-4 text-xs flex-wrap rounded-lg border bg-card p-2 px-3">
            <span>
              {t('summary_qty', 'Qty')}: <strong>{formatNumber(aggregates.totalQty)}m</strong>
            </span>
            <span>
              {t('summary_revenue', 'Revenue')}:{' '}
              <strong>{formatCurrency(aggregates.totalSelling, 'USD')}</strong>
            </span>
            <span>
              {t('summary_buying', 'Buying')}:{' '}
              <strong>{formatCurrency(aggregates.totalBuying, 'USD')}</strong>
            </span>
            <span>
              {t('summary_margin', 'Margin')}:{' '}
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
        emptyMessage={t('no_results', 'No orders match the filter.')}
      />
    </div>
  )
}
