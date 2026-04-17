'use client'

/**
 * 가격 관리 — D09 Screen M1.4 (가격 목록)
 * 참조: D04 §1 price_lists/price_list_items
 *       S05 §1 가격 체계, INT-001 "돈 남는지"
 */

import { useState, useMemo } from 'react'
import { MOCK_PRICE_LIST, type MockPriceListItem } from '@/lib/mock-data'
import { formatCurrency } from '@solto/shared'

const STATUS_OPTIONS = ['전체', 'ACTIVE', 'EXPIRED'] as const

export default function MasterPricesPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('전체')

  const filtered = useMemo(() =>
    MOCK_PRICE_LIST.filter(p => {
      if (statusFilter !== '전체' && p.status !== statusFilter) return false
      if (search) {
        const s = search.toLowerCase()
        return p.item_name.toLowerCase().includes(s) ||
          p.sp_name.toLowerCase().includes(s) ||
          p.item_id.toLowerCase().includes(s)
      }
      return true
    }),
  [search, statusFilter])

  const activePrices = MOCK_PRICE_LIST.filter(p => p.status === 'ACTIVE')
  const avgMarginPct = activePrices.length > 0
    ? activePrices.reduce((sum, p) => sum + ((p.selling_price - p.buying_price) / p.selling_price * 100), 0) / activePrices.length
    : 0

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">가격 관리</h1>
        <div className="flex gap-2">
          <button className="erp-btn-primary">+ 가격 등록</button>
          <button className="erp-btn-secondary">Excel 내보내기</button>
        </div>
      </div>

      {/* 요약 카드 */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">전체 가격 항목</p>
          <p className="text-2xl font-bold">{MOCK_PRICE_LIST.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">유효 가격</p>
          <p className="text-2xl font-bold text-green-600">{activePrices.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">만료 가격</p>
          <p className="text-2xl font-bold text-gray-400">{MOCK_PRICE_LIST.filter(p => p.status === 'EXPIRED').length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">평균 마진율</p>
          <p className="text-2xl font-bold text-green-600">{avgMarginPct.toFixed(1)}%</p>
        </div>
      </div>

      {/* 필터 */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            placeholder="아이템명/SP 검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="erp-input w-full"
          />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="erp-select">
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s === '전체' ? '상태' : s === 'ACTIVE' ? '유효' : '만료'}</option>)}
        </select>
        <span className="text-xs text-muted-foreground ml-2">총 {filtered.length}건</span>
      </div>

      {/* 가격 테이블 */}
      <div className="card-elevated overflow-x-auto">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">아이템</th>
              <th className="text-left">SP</th>
              <th className="text-center">브랜드</th>
              <th className="text-right">매출 (Selling)</th>
              <th className="text-right">매입 (Buying)</th>
              <th className="text-right">마진</th>
              <th className="text-right">마진율</th>
              <th className="text-center">적용 기간</th>
              <th className="text-center">상태</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((price, i) => {
              const margin = price.selling_price - price.buying_price
              const marginPct = (margin / price.selling_price * 100)
              return (
                <tr key={`${price.item_id}-${price.sp_id}-${i}`} className="">
                  <td className="">
                    <div>
                      <p className="font-medium">{price.item_name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{price.item_id}</p>
                    </div>
                  </td>
                  <td className="">{price.sp_name}</td>
                  <td className="text-center">
                    <span className="badge-status bg-muted">{price.brand}</span>
                  </td>
                  <td className="text-right cell-mono">{formatCurrency(price.selling_price, 'USD')}</td>
                  <td className="text-right cell-mono">{formatCurrency(price.buying_price, 'USD')}</td>
                  <td className="p-2 text-right font-mono text-green-600">{formatCurrency(margin, 'USD')}</td>
                  <td className="text-right font-medium text-green-600">{marginPct.toFixed(1)}%</td>
                  <td className="text-center text-xs">
                    <span className="font-mono">{price.effective_from}</span>
                    <span className="text-muted-foreground"> ~ </span>
                    <span className="font-mono">{price.effective_to ?? '현재'}</span>
                  </td>
                  <td className="text-center">
                    <span className={`badge-status ${
                      price.status === 'ACTIVE' ? 'badge-green' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {price.status === 'ACTIVE' ? '유효' : '만료'}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-muted-foreground">
        ※ 마진율 = (Selling - Buying) / Selling &times; 100. CEO/경리만 조회 가능 (D03 §5).
      </div>
    </div>
  )
}
