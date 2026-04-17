'use client'

import { formatDate } from '@solto/shared'

const MOCK_SHIPMENTS = [
  { id: 'SH-001', status: 'BOOKING_REQUESTED', sp: 'DLUXE BATAAN', brand: 'MK', qty: 500, mode: 'SEA', forwarder: 'FV/MP', cutoff: '2026-04-16 11:00', etd: '2026-04-18', eta: '2026-04-21' },
  { id: 'SH-002', status: 'PACKED', sp: 'SUPERL(CAMBODIA)', brand: 'MK', qty: 200, mode: 'SEA', forwarder: 'ASI', cutoff: '2026-04-17', etd: '2026-04-19', eta: '2026-04-22' },
  { id: 'SH-003', status: 'SHIPPED', sp: 'JS CORPORATION', brand: 'MK', qty: 400, mode: 'SEA', forwarder: 'EUSU', cutoff: null, etd: '2026-04-10', eta: '2026-04-15' },
  { id: 'SH-004', status: 'DELIVERED', sp: '시몬느', brand: 'COACH', qty: 5, mode: 'SEA', forwarder: 'FV/MP', cutoff: null, etd: '2026-01-19', eta: '2026-01-22' },
]

const PIPELINE_STAGES = ['BOOKING_REQUESTED', 'PACKED', 'SHIPPED', 'DELIVERED'] as const
const STAGE_LABELS: Record<string, string> = {
  BOOKING_REQUESTED: '부킹 대기', PACKED: '패킹 완료', SHIPPED: '출하 완료', DELIVERED: '인도',
}

export default function ShipmentPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">출하 스케줄</h1>
        <div className="flex gap-3">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">+ 출하 등록</button>
          <button className="h-9 px-4 rounded-md border text-sm hover:bg-muted">자동 부킹</button>
        </div>
      </div>

      {/* 칸반 뷰 */}
      <div className="grid grid-cols-4 gap-4">
        {PIPELINE_STAGES.map(stage => {
          const items = MOCK_SHIPMENTS.filter(s => s.status === stage)
          return (
            <div key={stage} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{STAGE_LABELS[stage]}</h3>
                <span className="text-xs bg-muted px-1.5 py-0.5 rounded">{items.length}</span>
              </div>
              <div className="space-y-2 min-h-[100px]">
                {items.map(s => (
                  <div key={s.id} className="card-elevated p-3 hover:shadow-md transition-shadow cursor-pointer">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">{s.sp}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${
                        s.brand === 'MK' ? 'badge-blue' :
                        s.brand === 'COACH' ? 'badge-purple' :
                        'badge-gray'
                      }`}>{s.brand}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.qty}m / {s.mode}</p>
                    <p className="text-xs text-muted-foreground">ETD: {formatDate(s.etd)}</p>
                    {s.cutoff && (
                      <p className="text-xs text-orange-600 font-medium mt-1">
                        ⚠️ Cutoff: {s.cutoff}
                      </p>
                    )}
                  </div>
                ))}
                {items.length === 0 && (
                  <div className="flex items-center justify-center h-20 text-xs text-muted-foreground border border-dashed rounded">
                    없음
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
