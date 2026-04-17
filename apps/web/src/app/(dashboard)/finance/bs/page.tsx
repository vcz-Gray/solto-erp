'use client'

/**
 * B&S (매입매출) — D09 Screen 08 완전 구현
 * 참조: D09 §8.1~8.6 + SHP-002(양식) + SHP-003(8필드 매핑) + INT-001("돈 남는지")
 */

import { useState, useMemo } from 'react'
import { MOCK_BS } from '@/lib/mock-data'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'

const BRAND_OPTIONS = ['전체', 'MK', 'COACH', 'KS', 'DOMESTIC'] as const
const APPROVAL_OPTIONS = ['전체', 'DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'] as const
const APPROVAL_COLORS: Record<string, string> = {
  DRAFT: 'badge-gray', SUBMITTED: 'badge-yellow',
  APPROVED: 'badge-green', REJECTED: 'badge-red',
}

export default function BSPage() {
  const [brandFilter, setBrandFilter] = useState('전체')
  const [approvalFilter, setApprovalFilter] = useState('전체')
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

  const filtered = useMemo(() =>
    MOCK_BS.filter(bs => {
      if (brandFilter !== '전체' && bs.brand !== brandFilter) return false
      if (approvalFilter !== '전체' && bs.approval_status !== approvalFilter) return false
      return true
    }),
  [brandFilter, approvalFilter])

  const totalSelling = filtered.reduce((s, b) => s + b.selling_amount, 0)
  const totalBuying = filtered.reduce((s, b) => s + (b.buying_currency === 'KRW' ? b.buying_amount / 1332 : b.buying_amount), 0)
  const marginPct = totalSelling > 0 ? ((totalSelling - totalBuying) / totalSelling * 100) : 0

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">B&S (매입매출)</h1>
      </div>

      {/* D09 §8.3 필터 */}
      <div className="flex gap-2 items-center">
        <select value={brandFilter} onChange={e => setBrandFilter(e.target.value)} className="erp-select">
          {BRAND_OPTIONS.map(b => <option key={b} value={b}>{b === '전체' ? '브랜드' : b}</option>)}
        </select>
        <select value={approvalFilter} onChange={e => setApprovalFilter(e.target.value)} className="erp-select">
          {APPROVAL_OPTIONS.map(a => <option key={a} value={a}>{a === '전체' ? '결재상태' : a}</option>)}
        </select>
        <div className="flex-1" />
        <button disabled={selectedIds.size === 0} onClick={() => alert(`${selectedIds.size}건 CEO 결재 요청`)}
          className="h-8 px-3 rounded bg-primary text-primary-foreground text-xs disabled:opacity-40">CEO 결재 요청</button>
        <button className="erp-btn-secondary">Excel ↓</button>
        <button className="erp-btn-secondary">PDF ↓</button>
      </div>

      {/* 요약 카드 */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">총 매출 (USD)</p>
          <p className="text-2xl font-bold">{formatCurrency(totalSelling, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">총 매입 (환산 USD)</p>
          <p className="text-2xl font-bold">{formatCurrency(totalBuying, 'USD')}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">마진</p>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(totalSelling - totalBuying, 'USD')} ({marginPct.toFixed(1)}%)</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">결재 현황</p>
          <p className="text-sm mt-1">
            미결재: <strong className="text-yellow-600">{filtered.filter(b => b.approval_status !== 'APPROVED').length}건</strong>
            {' / '}완료: <strong className="text-green-600">{filtered.filter(b => b.approval_status === 'APPROVED').length}건</strong>
          </p>
        </div>
      </div>

      {/* B&S 테이블 */}
      <div className="card-elevated overflow-x-auto">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="w-8"><input type="checkbox" onChange={() => {
                if (selectedIds.size === filtered.length) setSelectedIds(new Set())
                else setSelectedIds(new Set(filtered.map(b => b.bs_id)))
              }} /></th>
              <th className="text-left">DATE</th>
              <th className="text-left">INV NO.</th>
              <th className="text-center">지역</th>
              <th className="text-left">브랜드</th>
              <th className="text-left">ITEM</th>
              <th className="text-right">Q&apos;TY</th>
              <th className="text-left">FAC.</th>
              <th className="text-right">매입</th>
              <th className="text-right">매출 ($)</th>
              <th className="text-right">마진%</th>
              <th className="text-center">결재</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(bs => (
              <tr key={bs.bs_id} className="">
                <td className=""><input type="checkbox" checked={selectedIds.has(bs.bs_id)} onChange={() => toggleSelect(bs.bs_id)} /></td>
                <td className="text-xs">{formatDate(bs.etd)}</td>
                <td className="cell-mono">{bs.invoice_id}</td>
                <td className="text-center">
                  <span className={`badge-status ${bs.bs_region === 'KR' ? 'badge-blue' : 'badge-green'}`}>
                    {bs.bs_region}
                  </span>
                </td>
                <td className="">{bs.brand}</td>
                <td className="">{bs.item_name}</td>
                <td className="text-right cell-mono">{formatNumber(bs.qty_m)}</td>
                <td className="">{bs.factory_name}</td>
                <td className="text-right cell-mono">{formatCurrency(bs.buying_amount, bs.buying_currency)}</td>
                <td className="text-right cell-mono">{formatCurrency(bs.selling_amount, 'USD')}</td>
                <td className="text-right font-medium text-green-600">{bs.margin_pct}%</td>
                <td className="text-center">
                  <span className={`badge-status ${APPROVAL_COLORS[bs.approval_status] ?? 'bg-gray-100'}`}>
                    {bs.approval_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* D09 §8.3 부가 비용 */}
      <div className="rounded-xl border bg-muted/30 p-4">
        <h3 className="text-sm font-semibold mb-2">부가 비용 (SHP-002)</h3>
        <div className="flex gap-6 text-sm text-muted-foreground flex-wrap">
          <span>택배비: $120</span>
          <span>수출용 파렛: ₩38,000</span>
          <span>부가세(SEA): ₩1,554,300</span>
          <span>COURIER FEE: $45</span>
          <span>통관비: ₩120,000</span>
        </div>
      </div>

      <div className="text-xs text-muted-foreground">
        ※ B&S 자동 매핑 (SHP-003): DATE=actual_ship_date | INV=invoice_number | ITEM=common_name | QTY=shipment_qty | FAC=factory_code | 매입=buying_price | SP=sp_name | 매출=selling_price
      </div>
    </div>
  )
}
