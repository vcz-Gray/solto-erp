'use client'

import { useState } from 'react'
import { MOCK_SALES_ORDERS } from '@/lib/mock-data'
import { formatCurrency, formatDate, formatNumber } from '@solto/shared'

export default function PIPage() {
  const [selectedSP, setSelectedSP] = useState<string>('all')
  const piUnissued = MOCK_SALES_ORDERS.filter(o => !o.pi_issued && o.status !== 'CANCELLED')
  const piIssued = MOCK_SALES_ORDERS.filter(o => o.pi_issued)

  const spList = [...new Set(piUnissued.map(o => o.sp_name))]
  const filtered = selectedSP === 'all' ? piUnissued : piUnissued.filter(o => o.sp_name === selectedSP)

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">PI 관리</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">PI 미발행</p>
          <p className="text-2xl font-bold text-orange-600">{piUnissued.length}건</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">PI 발행 완료</p>
          <p className="text-2xl font-bold text-green-600">{piIssued.length}건</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">3일 초과 미발행</p>
          <p className="text-2xl font-bold text-red-600">
            {piUnissued.filter(o => {
              const days = (Date.now() - new Date(o.order_date).getTime()) / 86400000
              return days > 3
            }).length}건
          </p>
        </div>
      </div>

      {/* SP 선택 필터 — INT-005: "특정 업체만 PI 선택 가능" */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium">SP 필터:</span>
        <select
          value={selectedSP}
          onChange={e => { setSelectedSP(e.target.value); setSelectedIds(new Set()) }}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">전체 ({piUnissued.length}건)</option>
          {spList.map(sp => (
            <option key={sp} value={sp}>{sp} ({piUnissued.filter(o => o.sp_name === sp).length}건)</option>
          ))}
        </select>
        <div className="flex-1" />
        <button
          disabled={selectedIds.size === 0}
          onClick={() => alert(`${selectedIds.size}건 PI 생성 → 미리보기로 이동`)}
          className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm disabled:opacity-50"
        >
          선택 {selectedIds.size}건 → PI 생성
        </button>
      </div>

      {/* 미발행 오더 목록 */}
      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="w-8">
                <input
                  type="checkbox"
                  checked={selectedIds.size === filtered.length && filtered.length > 0}
                  onChange={() => {
                    if (selectedIds.size === filtered.length) setSelectedIds(new Set())
                    else setSelectedIds(new Set(filtered.map(o => o.order_id)))
                  }}
                />
              </th>
              <th className="text-left">SP</th>
              <th className="text-left">PO#</th>
              <th className="text-left">아이템</th>
              <th className="text-left">컬러</th>
              <th className="text-right">수량(m)</th>
              <th className="text-right">단가</th>
              <th className="text-right">금액</th>
              <th className="text-left">납기</th>
              <th className="text-center">경과일</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(o => {
              const days = Math.floor((Date.now() - new Date(o.order_date).getTime()) / 86400000)
              const overdue = days > 3
              return (
                <tr key={o.order_id} className={`border-t hover:bg-muted/30 ${overdue ? 'bg-red-50' : ''}`}>
                  <td className="">
                    <input type="checkbox" checked={selectedIds.has(o.order_id)} onChange={() => toggleSelect(o.order_id)} />
                  </td>
                  <td className="font-medium">{o.sp_name}</td>
                  <td className="p-2 text-xs font-mono">{o.po_number}</td>
                  <td className="">{o.item_name}</td>
                  <td className="">{o.color}</td>
                  <td className="text-right cell-mono">{formatNumber(o.order_qty_m)}</td>
                  <td className="text-right cell-mono">{formatCurrency(o.selling_price, 'USD')}</td>
                  <td className="text-right cell-mono">{formatCurrency((o.selling_price ?? 0) * o.order_qty_m, 'USD')}</td>
                  <td className="text-xs">{formatDate(o.confirmed_xmill)}</td>
                  <td className="text-center">
                    {overdue
                      ? <span className="text-red-600 font-medium">{days}일 🔴</span>
                      : <span className="text-muted-foreground">{days}일</span>}
                  </td>
                </tr>
              )
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={10} className="p-8 text-center text-muted-foreground">PI 미발행 건이 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
