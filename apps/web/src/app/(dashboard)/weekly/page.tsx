'use client'

/**
 * 통합 위클리 — D09 Screen 03 완전 구현
 * 참조 체인: D09 §3.1~3.12 + D08 §2.2 + D07 §1~2 + MKO-001 + COO-001 + INT-001
 *
 * D09 §3.6a 기본 18컬럼:
 *   고정(5): 상태, 브랜드, SP, 아이템, 컬러
 *   기본(13): PO#, 구분, 오더수량, 출고, 잔여, Selling, Buying, 공장납기, SP납기, 공장, 목적지, 운송, PI
 * 추가 표시 가능(20): INV#, STPO, ML, B&S, 테스트, TC#, 오더타입, 이력, ...
 */

import { useState, useMemo, useCallback } from 'react'
import { MOCK_SALES_ORDERS, type MockSalesOrder, MOCK_BUSINESS_PARTNERS } from '@/lib/mock-data'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'

// ============================================================
// D09 §3.5 상태 정의
// ============================================================
const STATUS_CONFIG: Record<string, { icon: string; label: string }> = {
  DRAFT: { icon: '⚪', label: '임시' },
  CONFIRMED: { icon: '🔵', label: '확정' },
  IN_PRODUCTION: { icon: '🟡', label: '생산중' },
  READY_TO_SHIP: { icon: '🟠', label: '출하대기' },
  PARTIALLY_SHIPPED: { icon: '🟠', label: '부분출하' },
  SHIPPED: { icon: '🟢', label: '출하완료' },
  CLOSED: { icon: '🟢', label: '마감' },
  CANCELLED: { icon: '🔴', label: '취소' },
}

const BRAND_COLORS: Record<string, string> = {
  MK: 'badge-blue', COACH: 'badge-purple',
  KS: 'badge-pink', DOMESTIC: 'badge-gray',
}

// D09 §3.4 뷰 탭 — 전체/MK/Coach/KS/국내/ML건/미배정/출하예정
const VIEW_TABS = [
  { key: 'all', label: '전체' },
  { key: 'MK', label: 'MK' },
  { key: 'COACH', label: 'Coach' },
  { key: 'KS', label: 'KS' },
  { key: 'DOMESTIC', label: '국내' },
  { key: 'ml', label: 'ML건만' },
  { key: 'unassigned', label: '미배정' },
  { key: 'shipping_soon', label: '출하예정' },
] as const

// D09 §3.6a + 숨김 컬럼 — 전체 38필드 정의
interface ColumnDef {
  key: string
  label: string
  group: 'A' | 'B' | 'C' | 'D' | 'E' | 'F'
  defaultVisible: boolean
  fixed?: boolean
  align?: 'left' | 'right' | 'center'
  width?: string
  render: (o: MockSalesOrder) => React.ReactNode
}

function getCurrency(o: MockSalesOrder): string {
  return o.brand === 'DOMESTIC' ? 'KRW' : 'USD'
}

const ALL_COLUMNS: ColumnDef[] = [
  // 🔒 고정 5개
  { key: 'status', label: '상태', group: 'A', defaultVisible: true, fixed: true, width: 'w-12', align: 'center',
    render: (o) => <span title={STATUS_CONFIG[o.status]?.label}>{STATUS_CONFIG[o.status]?.icon ?? '⚪'}</span> },
  { key: 'brand', label: '브랜드', group: 'A', defaultVisible: true, fixed: true, width: 'w-16',
    render: (o) => <span className={`badge-status font-medium ${BRAND_COLORS[o.brand] ?? 'bg-gray-100'}`}>{o.brand}</span> },
  { key: 'sp_name', label: '거래선', group: 'A', defaultVisible: true, fixed: true,
    render: (o) => <span className="font-medium">{o.sp_name}</span> },
  { key: 'item_name', label: '아이템', group: 'A', defaultVisible: true, fixed: true,
    render: (o) => <span>{o.item_name}</span> },
  { key: 'color', label: '컬러', group: 'A', defaultVisible: true, fixed: true,
    render: (o) => <span className="text-xs">{o.color}</span> },
  // 기본 표시 13개
  { key: 'po_number', label: 'PO#', group: 'A', defaultVisible: true,
    render: (o) => <span className="font-mono text-xs">{o.po_number.length > 20 ? o.po_number.slice(0, 20) + '…' : o.po_number}</span> },
  { key: 'division', label: '구분', group: 'A', defaultVisible: true, width: 'w-20',
    render: (o) => o.division ? <span className="text-xs">{o.division}</span> : <span className="text-muted-foreground text-xs">-</span> },
  { key: 'order_qty_m', label: '수량(m)', group: 'B', defaultVisible: true, align: 'right',
    render: (o) => <span className="font-mono">{formatNumber(o.order_qty_m)}</span> },
  { key: 'shipped_qty_m', label: '출고', group: 'B', defaultVisible: true, align: 'right',
    render: (o) => <span className="font-mono">{formatNumber(o.shipped_qty_m)}</span> },
  { key: 'open_qty_m', label: '잔여', group: 'B', defaultVisible: true, align: 'right',
    render: (o) => <span className={`font-mono ${o.open_qty_m > 0 ? 'text-orange-600 font-semibold' : ''}`}>{formatNumber(o.open_qty_m)}</span> },
  { key: 'selling_price', label: 'Selling', group: 'C', defaultVisible: true, align: 'right',
    render: (o) => <span className="font-mono">{formatCurrency(o.selling_price, getCurrency(o))}</span> },
  { key: 'buying_price', label: 'Buying', group: 'C', defaultVisible: true, align: 'right',
    render: (o) => <span className="font-mono">{formatCurrency(o.buying_price, getCurrency(o))}</span> },
  { key: 'confirmed_xmill', label: '공장납기', group: 'D', defaultVisible: true,
    render: (o) => <span className="text-xs">{formatDate(o.confirmed_xmill)}</span> },
  { key: 'sp_request_date', label: 'SP납기', group: 'D', defaultVisible: true,
    render: (o) => <span className="text-xs">{formatDate(o.sp_request_date)}</span> },
  { key: 'factory_name', label: '공장', group: 'E', defaultVisible: true,
    render: (o) => o.factory_name ? <span>{o.factory_name}</span> : <span className="text-red-500 text-xs font-medium">미배정</span> },
  { key: 'ship_to_destination', label: '목적지', group: 'E', defaultVisible: true,
    render: (o) => <span className="text-xs">{o.ship_to_destination}</span> },
  { key: 'ship_mode', label: '운송', group: 'E', defaultVisible: true, width: 'w-14',
    render: (o) => <span className="text-xs">{o.ship_mode}</span> },
  { key: 'pi_issued', label: 'PI', group: 'E', defaultVisible: true, align: 'center', width: 'w-10',
    render: (o) => o.pi_issued ? <span>✅</span> : <span className="text-muted-foreground">-</span> },
  // 숨김 20개 (컬럼 설정에서 추가 가능)
  { key: 'invoice_number', label: 'INV#', group: 'E', defaultVisible: false,
    render: (o) => <span className="font-mono text-xs">{o.invoice_number ?? '-'}</span> },
  { key: 'stpo_number', label: 'STPO', group: 'E', defaultVisible: false,
    render: (o) => <span className="font-mono text-xs">{o.stpo_number ?? '-'}</span> },
  { key: 'ml_flag', label: 'ML', group: 'E', defaultVisible: false, align: 'center', width: 'w-10',
    render: (o) => o.ml_flag ? <span className="text-blue-600">✅</span> : <span className="text-muted-foreground">-</span> },
  { key: 'bs_reflected', label: 'B&S', group: 'E', defaultVisible: false, align: 'center', width: 'w-10',
    render: (o) => o.bs_reflected ? <span>✅</span> : <span className="text-muted-foreground">-</span> },
  { key: 'order_date', label: 'PO접수일', group: 'D', defaultVisible: false,
    render: (o) => <span className="text-xs">{formatDate(o.order_date)}</span> },
  { key: 'actual_ship_date', label: '실출하일', group: 'D', defaultVisible: false,
    render: (o) => <span className="text-xs">{formatDate(o.actual_ship_date)}</span> },
  { key: 'lead_time_weeks', label: 'LT(주)', group: 'D', defaultVisible: false, align: 'center',
    render: (o) => <span className="text-xs">{o.lead_time_weeks ?? '-'}</span> },
  { key: 'plan_month', label: '계획월', group: 'D', defaultVisible: false,
    render: (o) => <span className="text-xs">{o.plan_month ?? '-'}</span> },
  { key: 'season', label: '시즌', group: 'D', defaultVisible: false,
    render: (o) => <span className="text-xs">{o.season ?? '-'}</span> },
  { key: 'factory_price', label: '공장가', group: 'C', defaultVisible: false, align: 'right',
    render: (o) => <span className="font-mono text-xs">{formatCurrency(o.factory_price, getCurrency(o))}</span> },
  { key: 'order_type', label: '오더타입', group: 'F', defaultVisible: false,
    render: (o) => <span className="text-xs">{o.order_type}</span> },
  { key: 'development_status', label: '개발상태', group: 'F', defaultVisible: false,
    render: (o) => <span className="text-xs">{o.development_status ?? '-'}</span> },
  { key: 'physical_test', label: '물리TEST', group: 'F', defaultVisible: false, align: 'center',
    render: (o) => {
      if (!o.physical_test) return <span className="text-muted-foreground text-xs">-</span>
      return <span className={`text-xs font-medium ${o.physical_test === 'PASS' ? 'text-green-600' : o.physical_test === 'FAIL' ? 'text-red-600' : 'text-yellow-600'}`}>{o.physical_test}</span>
    }},
  { key: 'chemical_test', label: '화학TEST', group: 'F', defaultVisible: false, align: 'center',
    render: (o) => {
      if (!o.chemical_test) return <span className="text-muted-foreground text-xs">-</span>
      return <span className={`text-xs font-medium ${o.chemical_test === 'PASS' ? 'text-green-600' : o.chemical_test === 'FAIL' ? 'text-red-600' : 'text-yellow-600'}`}>{o.chemical_test}</span>
    }},
  { key: 'tc_number', label: 'TC#', group: 'F', defaultVisible: false,
    render: (o) => <span className="font-mono text-xs">{o.tc_number ?? '-'}</span> },
  { key: 'comments', label: '이력', group: 'F', defaultVisible: false,
    render: (o) => <span className="text-xs max-w-[200px] truncate block" title={o.comments ?? ''}>{o.comments ?? '-'}</span> },
  { key: 'payment_terms', label: '결제조건', group: 'F', defaultVisible: false,
    render: (o) => <span className="text-xs">{o.payment_terms}</span> },
  { key: 'packing_status', label: '패킹', group: 'E', defaultVisible: false, align: 'center',
    render: (o) => o.packing_status ? <span className="text-xs">{o.packing_status}</span> : <span className="text-muted-foreground text-xs">-</span> },
]

const STATUS_OPTIONS = ['전체', 'DRAFT', 'CONFIRMED', 'IN_PRODUCTION', 'READY_TO_SHIP', 'PARTIALLY_SHIPPED', 'SHIPPED', 'CLOSED'] as const

export default function WeeklyPage() {
  // 필터 상태
  const [viewTab, setViewTab] = useState('all')
  const [statusFilter, setStatusFilter] = useState('전체')
  const [seasonFilter, setSeasonFilter] = useState('전체')
  const [factoryFilter, setFactoryFilter] = useState('전체')
  const [spFilter, setSpFilter] = useState('전체')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // D09 §3.6 컬럼 설정
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    new Set(ALL_COLUMNS.filter(c => c.defaultVisible).map(c => c.key))
  )
  const [showColumnSettings, setShowColumnSettings] = useState(false)

  // 필터 옵션 추출
  const seasons = useMemo(() => ['전체', ...new Set(MOCK_SALES_ORDERS.map(o => o.season).filter(Boolean) as string[])], [])
  const factories = useMemo(() => ['전체', ...new Set(MOCK_SALES_ORDERS.map(o => o.factory_name).filter(Boolean))], [])
  const sps = useMemo(() => ['전체', ...new Set(MOCK_SALES_ORDERS.map(o => o.sp_name))], [])

  // D09 §3.4 뷰 탭 + 필터 적용
  const filteredOrders = useMemo(() => {
    return MOCK_SALES_ORDERS.filter(o => {
      // 뷰 탭
      if (viewTab === 'ml' && !o.ml_flag) return false
      if (viewTab === 'unassigned' && o.factory_name) return false
      if (viewTab === 'shipping_soon' && !['READY_TO_SHIP', 'IN_PRODUCTION'].includes(o.status)) return false
      if (['MK', 'COACH', 'KS', 'DOMESTIC'].includes(viewTab) && o.brand !== viewTab) return false
      // 필터
      if (statusFilter !== '전체' && o.status !== statusFilter) return false
      if (seasonFilter !== '전체' && o.season !== seasonFilter) return false
      if (factoryFilter !== '전체' && o.factory_name !== factoryFilter) return false
      if (spFilter !== '전체' && o.sp_name !== spFilter) return false
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        return o.po_number.toLowerCase().includes(q) || o.item_name.toLowerCase().includes(q) ||
               o.sp_name.toLowerCase().includes(q) || o.order_id.toLowerCase().includes(q)
      }
      return true
    })
  }, [viewTab, statusFilter, seasonFilter, factoryFilter, spFilter, searchQuery])

  // 하단 집계
  const aggregates = useMemo(() => {
    const target = selectedIds.size > 0 ? filteredOrders.filter(o => selectedIds.has(o.order_id)) : filteredOrders
    return {
      count: target.length,
      totalQty: target.reduce((s, o) => s + o.order_qty_m, 0),
      totalSelling: target.reduce((s, o) => s + (o.selling_price ?? 0) * o.order_qty_m, 0),
      totalBuying: target.reduce((s, o) => s + (o.buying_price ?? 0) * o.order_qty_m, 0),
    }
  }, [filteredOrders, selectedIds])

  const marginPct = aggregates.totalSelling > 0 ? ((1 - aggregates.totalBuying / aggregates.totalSelling) * 100) : 0

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const toggleSelectAll = useCallback(() => {
    setSelectedIds(prev =>
      prev.size === filteredOrders.length ? new Set() : new Set(filteredOrders.map(o => o.order_id))
    )
  }, [filteredOrders])

  const toggleColumn = (key: string) => {
    setVisibleColumns(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const activeColumns = ALL_COLUMNS.filter(c => c.fixed || visibleColumns.has(c.key))

  return (
    <div className="flex flex-col h-full">
      {/* 헤더 */}
      <div className="p-6 pb-0 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">통합 위클리</h1>
          <div className="text-sm text-muted-foreground">
            D08 통합 38필드 | 표시: {activeColumns.length}컬럼
          </div>
        </div>

        {/* D09 §3.4 뷰 탭 */}
        <div className="flex gap-1 flex-wrap">
          {VIEW_TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => { setViewTab(tab.key); setSelectedIds(new Set()) }}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                viewTab === tab.key ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* D09 §3.4 필터 바 */}
        <div className="flex gap-2 items-center flex-wrap">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="erp-select">
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s === '전체' ? '상태' : STATUS_CONFIG[s]?.label ?? s}</option>)}
          </select>
          <select value={seasonFilter} onChange={e => setSeasonFilter(e.target.value)} className="erp-select">
            {seasons.map(s => <option key={s} value={s}>{s === '전체' ? '시즌' : s}</option>)}
          </select>
          <select value={factoryFilter} onChange={e => setFactoryFilter(e.target.value)} className="erp-select">
            {factories.map(f => <option key={f} value={f}>{f === '전체' ? '공장' : f}</option>)}
          </select>
          <select value={spFilter} onChange={e => setSpFilter(e.target.value)} className="erp-select">
            {sps.map(s => <option key={s} value={s}>{s === '전체' ? 'SP' : s}</option>)}
          </select>
          <input
            type="text" placeholder="PO#/아이템/SP 검색..." value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="h-8 w-52 rounded border bg-background px-2 text-xs placeholder:text-muted-foreground"
          />
          <div className="flex-1" />
          {/* D09 §3.4 액션 바 */}
          <button className="erp-btn-primary">+ 새 오더</button>
          <button className="erp-btn-secondary">PO 가져오기</button>
          <button className="erp-btn-secondary">Excel ↓</button>
          <button
            onClick={() => setShowColumnSettings(!showColumnSettings)}
            className={`h-8 px-3 rounded border text-xs hover:bg-muted ${showColumnSettings ? 'bg-primary/10 text-primary' : ''}`}
          >
            ⚙️ 컬럼
          </button>
        </div>

        {/* D09 §3.6 컬럼 설정 패널 */}
        {showColumnSettings && (
          <div className="card-elevated p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">컬럼 설정 ({visibleColumns.size}개 선택)</p>
              <div className="flex gap-2">
                <button onClick={() => setVisibleColumns(new Set(ALL_COLUMNS.filter(c => c.defaultVisible).map(c => c.key)))} className="text-xs text-primary hover:underline">기본값</button>
                <button onClick={() => setVisibleColumns(new Set(ALL_COLUMNS.map(c => c.key)))} className="text-xs text-primary hover:underline">전체 표시</button>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-2 text-xs">
              {(['A', 'B', 'C', 'D', 'E', 'F'] as const).map(group => (
                <div key={group} className="space-y-1">
                  <p className="font-semibold text-muted-foreground">[{group}] {
                    group === 'A' ? '식별' : group === 'B' ? '수량' : group === 'C' ? '가격' :
                    group === 'D' ? '일정' : group === 'E' ? '문서' : '품질'
                  }</p>
                  {ALL_COLUMNS.filter(c => c.group === group && !c.fixed).map(col => (
                    <label key={col.key} className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox" checked={visibleColumns.has(col.key)}
                        onChange={() => toggleColumn(col.key)} className="rounded"
                      />
                      <span>{col.label}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* D09 §3.4 데이터 테이블 */}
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
                  {activeColumns.map(col => (
                    <th key={col.key} className={`${
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                    } ${col.width ?? ''}`}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map(order => (
                  <tr key={order.order_id} className={`${
                    selectedIds.has(order.order_id) ? 'row-selected' : ''
                  }`}>
                    <td className="!px-2">
                      <input type="checkbox" checked={selectedIds.has(order.order_id)}
                        onChange={() => toggleSelect(order.order_id)} className="rounded" />
                    </td>
                    {activeColumns.map(col => (
                      <td key={col.key} className={`${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      } ${col.width ?? ''}`}>
                        {col.render(order)}
                      </td>
                    ))}
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr><td colSpan={activeColumns.length + 1} className="p-8 text-center text-muted-foreground">조건에 맞는 오더가 없습니다.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* D09 §3.4 하단 요약 바 */}
      <div className="border-t bg-card p-2 px-6 flex items-center gap-4 text-xs flex-wrap">
        <span className="font-medium">
          {selectedIds.size > 0 ? `선택 ${selectedIds.size}건` : `결과 ${aggregates.count}건`}
        </span>
        <span>수량: <strong>{formatNumber(aggregates.totalQty)}m</strong></span>
        <span>매출: <strong>{formatCurrency(aggregates.totalSelling, 'USD')}</strong></span>
        <span>매입: <strong>{formatCurrency(aggregates.totalBuying, 'USD')}</strong></span>
        <span>마진: <strong className={marginPct > 0 ? 'text-green-600' : 'text-red-600'}>{marginPct.toFixed(1)}%</strong></span>
        <div className="flex-1" />
        <button disabled={selectedIds.size === 0} className="h-7 px-3 rounded border text-xs hover:bg-muted disabled:opacity-40">PI 생성</button>
        <button disabled={selectedIds.size === 0} className="h-7 px-3 rounded border text-xs hover:bg-muted disabled:opacity-40">STPO 생성</button>
        <button disabled={selectedIds.size === 0} className="h-7 px-3 rounded border text-xs hover:bg-muted disabled:opacity-40">Allocation</button>
      </div>
    </div>
  )
}
