'use client'

import { formatNumber } from '@solto/shared'

const MOCK_INK = [
  { machine: 'Machine 1', C: 0.15, M: 0.24, Y: 0.005, BK: 0.31, LC: 0.09, LM: 0.07, R: 0.18 },
  { machine: 'Machine 3', C: 0.33, M: 0.07, Y: 0.24, BK: 0.24, LC: 0.12, LM: 0.10, R: 0.05 },
  { machine: 'Machine 6', C: 0.39, M: 0.01, Y: 0.38, BK: 0.37, LC: 0.41, LM: 0.26, R: 0.45 },
  { machine: 'Machine 7', C: 0.21, M: 0.14, Y: 0.12, BK: 0.18, LC: 0.58, LM: 0.24, R: 0.12 },
]

const MOCK_WASTE = [
  { month: '1월', ink_kg: 12.5, cartridge: 8, other_kg: 3.2 },
  { month: '2월', ink_kg: 11.8, cartridge: 7, other_kg: 2.9 },
  { month: '3월', ink_kg: 13.2, cartridge: 9, other_kg: 3.5 },
]

const INK_COLORS = ['C', 'M', 'Y', 'BK', 'LC', 'LM', 'R'] as const
const INK_LABELS: Record<string, string> = { C: '시안', M: '마젠타', Y: '옐로', BK: '블랙', LC: '라이트시안', LM: '라이트마젠타', R: '레드(특수)' }
const LOW_THRESHOLD = 0.05

export default function DTPPage() {
  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">DTP / 잉크 관리</h1>
      <p className="text-sm text-muted-foreground">VN Design팀 — SKS INTERNATIONAL CO., LTD.</p>

      {/* 잉크 재고 */}
      <div>
        <h2 className="text-lg font-semibold mb-3">잉크 재고 현황 (7색 × 4대)</h2>
        <div className="card-elevated overflow-x-auto">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">인쇄기</th>
                {INK_COLORS.map(c => (
                  <th key={c} className="text-center" title={INK_LABELS[c]}>{c}</th>
                ))}
                <th className="p-2 text-right font-bold">합계(box)</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_INK.map(row => {
                const total = INK_COLORS.reduce((s, c) => s + (row[c as keyof typeof row] as number), 0)
                return (
                  <tr key={row.machine} className="">
                    <td className="font-medium">{row.machine}</td>
                    {INK_COLORS.map(c => {
                      const val = row[c as keyof typeof row] as number
                      const isLow = val < LOW_THRESHOLD
                      return (
                        <td key={c} className={`p-2 text-center font-mono ${isLow ? 'badge-red font-bold' : ''}`}>
                          {val.toFixed(2)}
                          {isLow && ' ⚠️'}
                        </td>
                      )
                    })}
                    <td className="p-2 text-right font-mono font-bold">{total.toFixed(2)}</td>
                  </tr>
                )
              })}
              {/* 합계 행 */}
              <tr className="border-t bg-muted/30 font-bold">
                <td className="">합계 (box)</td>
                {INK_COLORS.map(c => {
                  const total = MOCK_INK.reduce((s, row) => s + (row[c as keyof typeof row] as number), 0)
                  return <td key={c} className="p-2 text-center font-mono">{total.toFixed(2)}</td>
                })}
                <td className="text-right cell-mono">
                  {MOCK_INK.reduce((s, row) => s + INK_COLORS.reduce((ss, c) => ss + (row[c as keyof typeof row] as number), 0), 0).toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground mt-2">⚠️ 빨간 셀 = 잔량 {LOW_THRESHOLD} box 미만 (발주 필요). 잉크 부족 = DTP 중단 = 생산 지연!</p>
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">잉크 재고 입력</button>
        <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">발주 요청</button>
      </div>

      {/* 폐기물 (ESG) */}
      <div>
        <h2 className="text-lg font-semibold mb-3">DTP 폐기물 (ESG)</h2>
        <div className="card-elevated">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">월</th>
                <th className="text-right">잉크 폐기물(kg)</th>
                <th className="text-right">카트리지(개)</th>
                <th className="text-right">기타(kg)</th>
                <th className="p-2 text-right font-bold">총량</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_WASTE.map(w => (
                <tr key={w.month} className="">
                  <td className="">{w.month}</td>
                  <td className="text-right cell-mono">{w.ink_kg}</td>
                  <td className="text-right cell-mono">{w.cartridge}</td>
                  <td className="text-right cell-mono">{w.other_kg}</td>
                  <td className="p-2 text-right font-mono font-bold">{(w.ink_kg + w.other_kg).toFixed(1)}kg + {w.cartridge}개</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
