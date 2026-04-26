'use client'

/**
 * 통합 위클리 — D09 Screen 03
 * 모든 표시 텍스트는 i18n_terms (DB) 기반.
 */

import { useState, useMemo, useCallback } from 'react'
import { useTranslations } from 'next-intl'
import { MOCK_SALES_ORDERS, type MockSalesOrder } from '@/lib/mock-data'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'

// 상태 코드 → i18n 키 (color-coded icon은 코드)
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

interface ColumnDef {
  key: string
  labelKey: string
  group: 'A' | 'B' | 'C' | 'D' | 'E' | 'F'
  defaultVisible: boolean
  fixed?: boolean
  align?: 'left' | 'right' | 'center'
  width?: string
  render: (o: MockSalesOrder, t: (k: string, v?: Record<string, unknown>) => string) => React.ReactNode
}

function getCurrency(o: MockSalesOrder): string {
  return o.brand === 'DOMESTIC' ? 'KRW' : 'USD'
}

const ALL_COLUMNS: ColumnDef[] = [
  { key: 'status', labelKey: 'col_status', group: 'A', defaultVisible: true, fixed: true, width: 'w-12', align: 'center',
    render: (o, t) => <span title={STATUS_KEYS[o.status] ? t(STATUS_KEYS[o.status]!) : o.status}>{STATUS_ICONS[o.status] ?? '⚪'}</span> },
  { key: 'brand', labelKey: 'col_brand', group: 'A', defaultVisible: true, fixed: true, width: 'w-16',
    render: (o) => <span className={`badge-status font-medium ${BRAND_COLORS[o.brand] ?? 'bg-gray-100'}`}>{o.brand}</span> },
  { key: 'sp_name', labelKey: 'col_sp', group: 'A', defaultVisible: true, fixed: true,
    render: (o) => <span className="font-medium">{o.sp_name}</span> },
  { key: 'item_name', labelKey: 'col_item', group: 'A', defaultVisible: true, fixed: true,
    render: (o) => <span>{o.item_name}</span> },
  { key: 'color', labelKey: 'col_color', group: 'A', defaultVisible: true, fixed: true,
    render: (o, t) => (
      <span className="inline-flex items-center gap-1 text-xs">
        {o.color}
        {o.color_validity && (
          <span title={
            o.color_validity === 'CONFIRMED' ? t('color_valid_confirmed') :
            o.color_validity === 'EXPIRING' ? t('color_valid_expiring') :
            o.color_validity === 'EXPIRED' ? t('color_valid_expired') : t('color_valid_unconfirmed')
          }>
            {o.color_validity === 'CONFIRMED' ? '🟢' :
             o.color_validity === 'EXPIRING' ? '🟡' :
             o.color_validity === 'EXPIRED' ? '🔴' : '⚪'}
          </span>
        )}
      </span>
    ) },
  { key: 'po_number', labelKey: 'col_po', group: 'A', defaultVisible: true,
    render: (o) => <span className="font-mono text-xs">{o.po_number.length > 20 ? o.po_number.slice(0, 20) + '…' : o.po_number}</span> },
  { key: 'division', labelKey: 'col_division', group: 'A', defaultVisible: true, width: 'w-20',
    render: (o) => o.division ? <span className="text-xs">{o.division}</span> : <span className="text-muted-foreground text-xs">-</span> },
  { key: 'order_qty_m', labelKey: 'col_qty_m', group: 'B', defaultVisible: true, align: 'right',
    render: (o) => <span className="font-mono">{formatNumber(o.order_qty_m)}</span> },
  { key: 'shipped_qty_m', labelKey: 'col_shipped_open', group: 'B', defaultVisible: true, align: 'right',
    render: (o) => (
      <span className="font-mono text-xs">
        <span className={o.shipped_qty_m > 0 ? 'text-emerald-600' : 'text-muted-foreground'}>
          {formatNumber(o.shipped_qty_m)}
        </span>
        <span className="text-muted-foreground mx-0.5">/</span>
        <span className={o.open_qty_m > 0 ? 'text-orange-600 font-semibold' : 'text-muted-foreground'}>
          {formatNumber(o.open_qty_m)}
        </span>
      </span>
    ) },
  { key: 'selling_price', labelKey: 'col_selling', group: 'C', defaultVisible: true, align: 'right',
    render: (o) => (
      <span className="inline-flex items-center gap-1 font-mono text-xs">
        {formatCurrency(o.selling_price, getCurrency(o))}
        {o.price_source && o.price_source !== 'NEW' && (
          <span className={`badge-status text-[10px] ${
            o.price_source === 'ML' ? 'badge-blue' :
            o.price_source === 'SURCHARGE' ? 'badge-orange' : 'badge-gray'
          }`} title={o.price_source}>
            {o.price_source}
          </span>
        )}
      </span>
    ) },
  { key: 'buying_price', labelKey: 'col_buying', group: 'C', defaultVisible: true, align: 'right',
    render: (o) => <span className="font-mono">{formatCurrency(o.buying_price, getCurrency(o))}</span> },
  { key: 'confirmed_xmill', labelKey: 'col_factory_due', group: 'D', defaultVisible: true,
    render: (o) => <span className="text-xs">{formatDate(o.confirmed_xmill)}</span> },
  { key: 'sp_request_date', labelKey: 'col_sp_due', group: 'D', defaultVisible: true,
    render: (o) => <span className="text-xs">{formatDate(o.sp_request_date)}</span> },
  { key: 'factory_name', labelKey: 'col_factory', group: 'E', defaultVisible: true,
    render: (o, t) => o.factory_name ? <span>{o.factory_name}</span> : <span className="text-red-500 text-xs font-medium">{t('unassigned_label')}</span> },
  { key: 'ship_to_destination', labelKey: 'col_destination', group: 'E', defaultVisible: true,
    render: (o) => <span className="text-xs">{o.ship_to_destination}</span> },
  { key: 'ship_mode', labelKey: 'col_ship_mode', group: 'E', defaultVisible: true, width: 'w-14',
    render: (o) => <span className="text-xs">{o.ship_mode}</span> },
  { key: 'pi_issued', labelKey: 'col_pi', group: 'E', defaultVisible: true, align: 'center', width: 'w-10',
    render: (o) => o.pi_issued ? <span>✅</span> : <span className="text-muted-foreground">-</span> },
  { key: 'invoice_number', labelKey: 'col_inv', group: 'E', defaultVisible: false,
    render: (o) => <span className="font-mono text-xs">{o.invoice_number ?? '-'}</span> },
  { key: 'stpo_number', labelKey: 'col_stpo', group: 'E', defaultVisible: false,
    render: (o) => <span className="font-mono text-xs">{o.stpo_number ?? '-'}</span> },
  { key: 'ml_flag', labelKey: 'col_ml', group: 'E', defaultVisible: false, align: 'center', width: 'w-10',
    render: (o) => o.ml_flag ? <span className="text-blue-600">✅</span> : <span className="text-muted-foreground">-</span> },
  { key: 'bs_reflected', labelKey: 'col_bs', group: 'E', defaultVisible: false, align: 'center', width: 'w-10',
    render: (o) => o.bs_reflected ? <span>✅</span> : <span className="text-muted-foreground">-</span> },
  { key: 'order_date', labelKey: 'col_po_received', group: 'D', defaultVisible: false,
    render: (o) => <span className="text-xs">{formatDate(o.order_date)}</span> },
  { key: 'actual_ship_date', labelKey: 'col_actual_ship', group: 'D', defaultVisible: false,
    render: (o, t) => {
      const ships = o.shipments ?? (o.actual_ship_date ? [{ ship_date: o.actual_ship_date, qty_m: o.shipped_qty_m, invoice_number: o.invoice_number ?? '-' }] : [])
      if (ships.length === 0) return <span className="text-muted-foreground text-xs">-</span>
      if (ships.length === 1) return <span className="text-xs">{formatDate(ships[0]?.ship_date)}</span>
      return (
        <span className="text-xs" title={ships.map((s) => `${s.ship_date} (${s.qty_m}m, ${s.invoice_number})`).join('\n')}>
          {formatDate(ships[0]?.ship_date)}
          <span className="text-muted-foreground ml-1">{t('extra_count', { n: ships.length - 1 })}</span>
        </span>
      )
    } },
  { key: 'lead_time_weeks', labelKey: 'col_lt_weeks', group: 'D', defaultVisible: false, align: 'center',
    render: (o) => <span className="text-xs">{o.lead_time_weeks ?? '-'}</span> },
  { key: 'plan_month', labelKey: 'col_plan_month', group: 'D', defaultVisible: false,
    render: (o) => <span className="text-xs">{o.plan_month ?? '-'}</span> },
  { key: 'season', labelKey: 'col_season', group: 'D', defaultVisible: false,
    render: (o) => <span className="text-xs">{o.season ?? '-'}</span> },
  { key: 'factory_price', labelKey: 'col_factory_price', group: 'C', defaultVisible: false, align: 'right',
    render: (o) => <span className="font-mono text-xs">{formatCurrency(o.factory_price, getCurrency(o))}</span> },
  { key: 'order_type', labelKey: 'col_order_type', group: 'F', defaultVisible: false,
    render: (o) => <span className="text-xs">{o.order_type}</span> },
  { key: 'development_status', labelKey: 'col_dev_status', group: 'F', defaultVisible: false,
    render: (o) => <span className="text-xs">{o.development_status ?? '-'}</span> },
  { key: 'physical_test', labelKey: 'col_physical_test', group: 'F', defaultVisible: false, align: 'center',
    render: (o) => {
      if (!o.physical_test) return <span className="text-muted-foreground text-xs">-</span>
      return <span className={`text-xs font-medium ${o.physical_test === 'PASS' ? 'text-green-600' : o.physical_test === 'FAIL' ? 'text-red-600' : 'text-yellow-600'}`}>{o.physical_test}</span>
    } },
  { key: 'chemical_test', labelKey: 'col_chemical_test', group: 'F', defaultVisible: false, align: 'center',
    render: (o) => {
      if (!o.chemical_test) return <span className="text-muted-foreground text-xs">-</span>
      return <span className={`text-xs font-medium ${o.chemical_test === 'PASS' ? 'text-green-600' : o.chemical_test === 'FAIL' ? 'text-red-600' : 'text-yellow-600'}`}>{o.chemical_test}</span>
    } },
  { key: 'tc_number', labelKey: 'col_tc', group: 'F', defaultVisible: false,
    render: (o) => <span className="font-mono text-xs">{o.tc_number ?? '-'}</span> },
  { key: 'comments', labelKey: 'col_history', group: 'F', defaultVisible: false,
    render: (o) => <span className="text-xs max-w-[200px] truncate block" title={o.comments ?? ''}>{o.comments ?? '-'}</span> },
  { key: 'payment_terms', labelKey: 'col_payment_terms', group: 'F', defaultVisible: false,
    render: (o) => <span className="text-xs">{o.payment_terms}</span> },
  { key: 'packing_status', labelKey: 'col_packing', group: 'E', defaultVisible: false, align: 'center',
    render: (o) => o.packing_status ? <span className="text-xs">{o.packing_status}</span> : <span className="text-muted-foreground text-xs">-</span> },
]

const STATUS_OPTIONS = ['all', 'DRAFT', 'CONFIRMED', 'IN_PRODUCTION', 'READY_TO_SHIP', 'PARTIALLY_SHIPPED', 'SHIPPED', 'CLOSED'] as const

export default function WeeklyPage() {
  const t = useTranslations('weekly')

  const [viewTab, setViewTab] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [seasonFilter, setSeasonFilter] = useState('all')
  const [factoryFilter, setFactoryFilter] = useState('all')
  const [spFilter, setSpFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    new Set(ALL_COLUMNS.filter((c) => c.defaultVisible).map((c) => c.key)),
  )
  const [showColumnSettings, setShowColumnSettings] = useState(false)

  const seasons = useMemo(() => ['all', ...new Set(MOCK_SALES_ORDERS.map((o) => o.season).filter(Boolean) as string[])], [])
  const factories = useMemo(() => ['all', ...new Set(MOCK_SALES_ORDERS.map((o) => o.factory_name).filter(Boolean))], [])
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
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        return o.po_number.toLowerCase().includes(q) || o.item_name.toLowerCase().includes(q) ||
          o.sp_name.toLowerCase().includes(q) || o.order_id.toLowerCase().includes(q)
      }
      return true
    })
  }, [viewTab, statusFilter, seasonFilter, factoryFilter, spFilter, searchQuery])

  const aggregates = useMemo(() => {
    const target = selectedIds.size > 0 ? filteredOrders.filter((o) => selectedIds.has(o.order_id)) : filteredOrders
    return {
      count: target.length,
      totalQty: target.reduce((s, o) => s + o.order_qty_m, 0),
      totalSelling: target.reduce((s, o) => s + (o.selling_price ?? 0) * o.order_qty_m, 0),
      totalBuying: target.reduce((s, o) => s + (o.buying_price ?? 0) * o.order_qty_m, 0),
    }
  }, [filteredOrders, selectedIds])

  const marginPct = aggregates.totalSelling > 0 ? ((1 - aggregates.totalBuying / aggregates.totalSelling) * 100) : 0

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const toggleSelectAll = useCallback(() => {
    setSelectedIds((prev) =>
      prev.size === filteredOrders.length ? new Set() : new Set(filteredOrders.map((o) => o.order_id)),
    )
  }, [filteredOrders])

  const toggleColumn = (key: string) => {
    setVisibleColumns((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const activeColumns = ALL_COLUMNS.filter((c) => c.fixed || visibleColumns.has(c.key))

  return (
    <div className="flex flex-col h-full">
      <div className="p-6 pb-0 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">{t('title')}</h1>
        </div>

        <div className="flex gap-1 flex-wrap">
          {VIEW_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => { setViewTab(tab.key); setSelectedIds(new Set()) }}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                viewTab === tab.key ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>

        <div className="flex gap-2 items-center flex-wrap">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="erp-select">
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? t('filter_status') : (STATUS_KEYS[s] ? t(STATUS_KEYS[s]!) : s)}
              </option>
            ))}
          </select>
          <select value={seasonFilter} onChange={(e) => setSeasonFilter(e.target.value)} className="erp-select">
            {seasons.map((s) => (
              <option key={s} value={s}>{s === 'all' ? t('filter_season') : s}</option>
            ))}
          </select>
          <select value={factoryFilter} onChange={(e) => setFactoryFilter(e.target.value)} className="erp-select">
            {factories.map((f) => (
              <option key={f} value={f}>{f === 'all' ? t('filter_factory') : f}</option>
            ))}
          </select>
          <select value={spFilter} onChange={(e) => setSpFilter(e.target.value)} className="erp-select">
            {sps.map((s) => (
              <option key={s} value={s}>{s === 'all' ? 'SP' : s}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder={t('search_placeholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 w-52 rounded border bg-background px-2 text-xs placeholder:text-muted-foreground"
          />
          <div className="flex-1" />
          <select className="erp-select" title={t('preset')} defaultValue="default">
            <option value="default">{t('preset_my')}</option>
            <option value="mk_order">{t('preset_mk_order')}</option>
            <option value="coach_order">{t('preset_coach_order')}</option>
            <option value="shipping">{t('preset_shipping')}</option>
            <option value="save_new">{t('preset_save_new')}</option>
          </select>
          <button
            disabled={selectedIds.size === 0}
            className="erp-btn-secondary disabled:opacity-40"
          >
            {t('bulk_edit')} {selectedIds.size > 0 && `(${selectedIds.size})`}
          </button>
          <button className="erp-btn-primary">+ {t('new_order')}</button>
          <button className="erp-btn-secondary">{t('import_po')}</button>
          <button className="erp-btn-secondary">{t('export_excel')} ↓</button>
          <button
            onClick={() => setShowColumnSettings(!showColumnSettings)}
            className={`h-8 px-3 rounded border text-xs hover:bg-muted ${showColumnSettings ? 'bg-primary/10 text-primary' : ''}`}
          >
            ⚙️ {t('columns_btn')}
          </button>
        </div>

        {showColumnSettings && (
          <div className="card-elevated p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">{t('column_settings', { count: visibleColumns.size })}</p>
              <div className="flex gap-2">
                <button onClick={() => setVisibleColumns(new Set(ALL_COLUMNS.filter((c) => c.defaultVisible).map((c) => c.key)))} className="text-xs text-primary hover:underline">{t('default_columns')}</button>
                <button onClick={() => setVisibleColumns(new Set(ALL_COLUMNS.map((c) => c.key)))} className="text-xs text-primary hover:underline">{t('show_all_columns')}</button>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-2 text-xs">
              {(['A', 'B', 'C', 'D', 'E', 'F'] as const).map((group) => (
                <div key={group} className="space-y-1">
                  <p className="font-semibold text-muted-foreground">[{group}] {t(`group_${group.toLowerCase()}`)}</p>
                  {ALL_COLUMNS.filter((c) => c.group === group && !c.fixed).map((col) => (
                    <label key={col.key} className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={visibleColumns.has(col.key)}
                        onChange={() => toggleColumn(col.key)}
                        className="rounded"
                      />
                      <span>{t(col.labelKey)}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto px-6 pt-3">
        <div className="card-elevated">
          <div className="overflow-x-auto">
            <table className="erp-table">
              <thead>
                <tr>
                  <th className="w-8 !px-2">
                    <input type="checkbox" checked={selectedIds.size === filteredOrders.length && filteredOrders.length > 0}
                      onChange={toggleSelectAll} className="rounded" />
                  </th>
                  {activeColumns.map((col) => (
                    <th key={col.key} className={`${
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                    } ${col.width ?? ''}`}>
                      {t(col.labelKey)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.order_id} className={`${selectedIds.has(order.order_id) ? 'row-selected' : ''}`}>
                    <td className="!px-2">
                      <input type="checkbox" checked={selectedIds.has(order.order_id)}
                        onChange={() => toggleSelect(order.order_id)} className="rounded" />
                    </td>
                    {activeColumns.map((col) => (
                      <td key={col.key} className={`${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      } ${col.width ?? ''}`}>
                        {col.render(order, t as never)}
                      </td>
                    ))}
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr><td colSpan={activeColumns.length + 1} className="p-8 text-center text-muted-foreground">{t('no_results')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="border-t bg-card p-2 px-6 flex items-center gap-4 text-xs flex-wrap">
        <span className="font-medium">
          {selectedIds.size > 0 ? t('summary_selected', { n: selectedIds.size }) : t('summary_results', { n: aggregates.count })}
        </span>
        <span>{t('summary_qty')}: <strong>{formatNumber(aggregates.totalQty)}m</strong></span>
        <span>{t('summary_revenue')}: <strong>{formatCurrency(aggregates.totalSelling, 'USD')}</strong></span>
        <span>{t('summary_buying')}: <strong>{formatCurrency(aggregates.totalBuying, 'USD')}</strong></span>
        <span>{t('summary_margin')}: <strong className={marginPct > 0 ? 'text-green-600' : 'text-red-600'}>{marginPct.toFixed(1)}%</strong></span>
        <div className="flex-1" />
        <button disabled={selectedIds.size === 0} className="h-7 px-3 rounded border text-xs hover:bg-muted disabled:opacity-40">{t('create_pi')}</button>
        <button disabled={selectedIds.size === 0} className="h-7 px-3 rounded border text-xs hover:bg-muted disabled:opacity-40">{t('create_stpo')}</button>
        <button disabled={selectedIds.size === 0} className="h-7 px-3 rounded border text-xs hover:bg-muted disabled:opacity-40">Allocation</button>
      </div>
    </div>
  )
}
