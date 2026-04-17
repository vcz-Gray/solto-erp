'use client'

import { formatNumber } from '@solto/shared'

const MOCK_ML = [
  { ml_id: 1, season: 'FA26', item: 'MK SIG SM', color: 'BROWN', factory: 'FULIN', remaining: 50, recolor: 'YES', target_season: 'FA27', status: 'ACTIVE' },
  { ml_id: 2, season: 'SP26', item: 'MK SOLTO SAFFIANO 0.8mm', color: 'NAVY', factory: '유성', remaining: 30, recolor: 'PENDING', target_season: null, status: 'ACTIVE' },
  { ml_id: 3, season: 'TR25', item: 'MK SIG MD', color: 'BLACK', factory: 'FULIN', remaining: 120, recolor: 'NO', target_season: null, status: 'ACTIVE' },
  { ml_id: 4, season: 'HO25', item: 'MK SOLTO CROSSGRAIN 1.0mm', color: 'ACORN', factory: 'FULIN', remaining: 0, recolor: 'YES', target_season: 'SP26', status: 'CONSUMED' },
]

export default function MLPage() {
  const totalML = MOCK_ML.filter(m => m.status === 'ACTIVE').reduce((s, m) => s + m.remaining, 0)
  const consumedCount = MOCK_ML.filter(m => m.status === 'CONSUMED').length

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">ML (잔여재고) 관리</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">총 ML 재고</p>
          <p className="text-2xl font-bold">{formatNumber(totalML)}m</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">소진율</p>
          <p className="text-2xl font-bold">78%</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">리컬러 대기</p>
          <p className="text-2xl font-bold">{MOCK_ML.filter(m => m.recolor === 'PENDING').length}건</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">+ ML 등록 (시즌 종료)</button>
        <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">리컬러 요청</button>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-center">상태</th>
              <th className="text-left">시즌</th>
              <th className="text-left">아이템</th>
              <th className="text-left">컬러</th>
              <th className="text-left">공장</th>
              <th className="text-right">잔여(m)</th>
              <th className="text-center">리컬러</th>
              <th className="text-left">목표 시즌</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_ML.map(ml => (
              <tr key={ml.ml_id} className="">
                <td className="text-center">
                  <span className={`badge-status ${
                    ml.status === 'ACTIVE' ? 'badge-blue' :
                    ml.status === 'CONSUMED' ? 'badge-green' :
                    'badge-gray'
                  }`}>{ml.status}</span>
                </td>
                <td className="">{ml.season}</td>
                <td className="font-medium">{ml.item}</td>
                <td className="">{ml.color}</td>
                <td className="">{ml.factory}</td>
                <td className="text-right cell-mono">{formatNumber(ml.remaining)}</td>
                <td className="text-center">
                  {ml.recolor === 'YES' ? '✅ 가능' : ml.recolor === 'NO' ? '❌ 불가' : '⏳ 판단중'}
                </td>
                <td className="">{ml.target_season ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border bg-muted/30 p-4 text-sm">
        <p className="font-semibold mb-2">ML 규칙</p>
        <ul className="space-y-1 text-muted-foreground">
          <li>PO &lt; 300m: 잔여 전량 = ML</li>
          <li>300~1,000m: 5% 초과분 = ML</li>
          <li>1,000~3,000m: 3% 초과분 = ML</li>
          <li>※ FULIN(VN) + 한국 공장(유성/씨원/CNS) 모두 적용</li>
        </ul>
      </div>
    </div>
  )
}
