'use client'

import { MOCK_NC } from '@/lib/mock-data'
import { formatDate } from '@solto/shared'

export default function NCPage() {
  const openCount = MOCK_NC.filter(n => n.status === 'OPEN').length
  const cpsPending = MOCK_NC.filter(n => n.status === 'CPS_PENDING').length

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">NC 관리 (부적합)</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">미해결</p>
          <p className="text-2xl font-bold text-red-600">{openCount}건</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">보상 대기</p>
          <p className="text-2xl font-bold text-yellow-600">{cpsPending}건</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">이번 달 NC율</p>
          <p className="text-2xl font-bold">2.3%</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm">+ NC 등록</button>
      </div>

      <div className="card-elevated">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-center">상태</th>
              <th className="text-left">단계</th>
              <th className="text-left">날짜</th>
              <th className="text-left">브랜드</th>
              <th className="text-left">거래선</th>
              <th className="text-left">아이템</th>
              <th className="text-left">NC 코드</th>
              <th className="text-right">불량(m)</th>
              <th className="text-right">보상(m)</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_NC.map(nc => (
              <tr key={nc.nc_id} className="">
                <td className="text-center">
                  <span className={`badge-status ${
                    nc.status === 'OPEN' ? 'badge-red' :
                    nc.status === 'CPS_PENDING' ? 'badge-yellow' :
                    'badge-green'
                  }`}>{nc.status}</span>
                </td>
                <td className="text-xs">{nc.nc_stage === 'PRE_SHIPMENT' ? '출하 전' : '출하 후'}</td>
                <td className="text-xs">{formatDate(nc.called_out_date)}</td>
                <td className="">{nc.brand}</td>
                <td className="font-medium">{nc.sp_name}</td>
                <td className="">{nc.item_name}</td>
                <td className="">
                  <span className="px-1.5 py-0.5 rounded bg-muted text-xs">{nc.nc_code}</span>
                </td>
                <td className="text-right cell-mono">{nc.defective_qty_m}</td>
                <td className="text-right cell-mono">{nc.cps_qty_m}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
