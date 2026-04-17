'use client'

import { formatDate, formatNumber } from '@solto/shared'

const MOCK_FILM_QTY = [
  { item: 'T-79788-88', connie: 3000, reservation: 2500, rmpo: 2000, ordered: 1800, blanket: 500, kr_stock: 200, vn_stock: 1000 },
  { item: 'T-84866-88', connie: 1500, reservation: 1200, rmpo: 1000, ordered: 800, blanket: 200, kr_stock: 100, vn_stock: 500 },
]

const MOCK_FILM_TRANSFERS = [
  { id: 1, date: '2026-04-10', item: 'T-79788-88', qty: 400, dest: 'VN', tracking: '10005218', status: 'SHIPPED', erica_inv: 'ST-26-0220' },
  { id: 2, date: '2026-04-12', item: 'T-84866-88', qty: 600, dest: 'KR', tracking: '10005219', status: 'RECEIVED', erica_inv: '' },
]

export default function FilmPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">전사지 관리</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">+ 전사지 발주</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">이송 등록</button>
        </div>
      </div>

      {/* 5종 수량 현황 (SHP-011) */}
      <div>
        <h2 className="text-lg font-semibold mb-3">5종 수량 현황</h2>
        <div className="card-elevated overflow-x-auto">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">아이템</th>
                <th className="text-right">Connie</th>
                <th className="text-right">Reservation</th>
                <th className="text-right">RMPO</th>
                <th className="text-right">발주량</th>
                <th className="text-right">Blanket</th>
                <th className="text-right">KR 재고</th>
                <th className="text-right">VN 재고</th>
                <th className="p-2 text-right text-red-600">부족</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_FILM_QTY.map(f => {
                const shortage = f.rmpo - f.ordered - f.kr_stock - f.vn_stock
                return (
                  <tr key={f.item} className="">
                    <td className="p-2 font-mono text-xs font-medium">{f.item}</td>
                    <td className="text-right cell-mono">{formatNumber(f.connie)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.reservation)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.rmpo)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.ordered)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.blanket)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.kr_stock)}</td>
                    <td className="text-right cell-mono">{formatNumber(f.vn_stock)}</td>
                    <td className="p-2 text-right font-mono text-red-600 font-medium">
                      {shortage > 0 ? formatNumber(shortage) : '-'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground mt-2">※ Connie=코치 본사 필요량 | Reservation=예약 | RMPO=확정발주 | 발주량=선우테크 발주 | Blanket=예약(확정 전)</p>
      </div>

      {/* 이송 현황 */}
      <div>
        <h2 className="text-lg font-semibold mb-3">KR↔VN 이송 현황</h2>
        <div className="card-elevated">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">발주일</th>
                <th className="text-left">아이템</th>
                <th className="text-right">수량(m)</th>
                <th className="text-center">목적지</th>
                <th className="text-left">추적번호</th>
                <th className="text-center">상태</th>
                <th className="text-left">Erica INV</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_FILM_TRANSFERS.map(t => (
                <tr key={t.id} className="">
                  <td className="text-xs">{formatDate(t.date)}</td>
                  <td className="cell-mono">{t.item}</td>
                  <td className="text-right cell-mono">{formatNumber(t.qty)}</td>
                  <td className="text-center">
                    <span className={`badge-status ${t.dest === 'VN' ? 'badge-green' : 'badge-blue'}`}>{t.dest}</span>
                  </td>
                  <td className="p-2 text-xs font-mono">{t.tracking}</td>
                  <td className="text-center">
                    <span className={`badge-status ${t.status === 'RECEIVED' ? 'badge-green' : 'badge-yellow'}`}>{t.status}</span>
                  </td>
                  <td className="p-2 text-xs font-mono">{t.erica_inv || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground mt-2">※ 복수 CM# 한 발송에 포함 가능 | VN 주1회, KR 수시 | 4~5주 전 역산 발주</p>
      </div>
    </div>
  )
}
