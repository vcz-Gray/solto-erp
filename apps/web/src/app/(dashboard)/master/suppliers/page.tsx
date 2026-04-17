'use client'

/**
 * 거래선(SP) 마스터 — D09 Screen M1.4
 * 참조: D04 §1 business_partners/bp_brands
 *       S01 §2.2 SP 체계, MKO-002, VNS-005
 *       INT-001 "STELLA 하나인데 공장이 3개... 같이 묶여야 됨"
 */

import { useState, useMemo } from 'react'
import { MOCK_BUSINESS_PARTNERS } from '@/lib/mock-data'

type BpType = '전체' | 'CUSTOMER' | 'FACTORY'
const BP_TYPE_OPTIONS: BpType[] = ['전체', 'CUSTOMER', 'FACTORY']
const COUNTRY_OPTIONS = ['전체', 'KR', 'VN', 'KH', 'PH', 'CN'] as const

const BP_TYPE_COLORS: Record<string, string> = {
  CUSTOMER: 'badge-blue',
  FACTORY: 'badge-orange',
}

export default function MasterSuppliersPage() {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<BpType>('전체')
  const [countryFilter, setCountryFilter] = useState('전체')
  const [selectedBp, setSelectedBp] = useState<typeof MOCK_BUSINESS_PARTNERS[number] | null>(null)

  const filtered = useMemo(() =>
    MOCK_BUSINESS_PARTNERS.filter(bp => {
      if (typeFilter !== '전체' && bp.bp_type !== typeFilter) return false
      if (countryFilter !== '전체' && bp.country !== countryFilter) return false
      if (search) {
        const s = search.toLowerCase()
        return bp.legal_name.toLowerCase().includes(s) ||
          bp.kr_display_name.toLowerCase().includes(s) ||
          bp.bp_id.toLowerCase().includes(s)
      }
      return true
    }),
  [search, typeFilter, countryFilter])

  const customers = filtered.filter(bp => bp.bp_type === 'CUSTOMER')
  const factories = filtered.filter(bp => bp.bp_type === 'FACTORY')

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">거래선(SP) 마스터</h1>
        <div className="flex gap-2">
          <button className="erp-btn-primary">+ 거래선 추가</button>
          <button className="erp-btn-secondary">Excel 내보내기</button>
        </div>
      </div>

      {/* 요약 카드 */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">전체 거래선</p>
          <p className="text-2xl font-bold">{MOCK_BUSINESS_PARTNERS.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">고객 (SP)</p>
          <p className="text-2xl font-bold text-blue-600">{MOCK_BUSINESS_PARTNERS.filter(bp => bp.bp_type === 'CUSTOMER').length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">공장</p>
          <p className="text-2xl font-bold text-orange-600">{MOCK_BUSINESS_PARTNERS.filter(bp => bp.bp_type === 'FACTORY').length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">국가</p>
          <p className="text-2xl font-bold">{new Set(MOCK_BUSINESS_PARTNERS.map(bp => bp.country)).size}개국</p>
        </div>
      </div>

      {/* 필터 */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            placeholder="업체명/코드 검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="erp-input w-full"
          />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value as BpType)} className="erp-select">
          {BP_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t === '전체' ? '유형' : t === 'CUSTOMER' ? '고객' : '공장'}</option>)}
        </select>
        <select value={countryFilter} onChange={e => setCountryFilter(e.target.value)} className="erp-select">
          {COUNTRY_OPTIONS.map(c => <option key={c} value={c}>{c === '전체' ? '국가' : c}</option>)}
        </select>
        <span className="text-xs text-muted-foreground ml-2">총 {filtered.length}건</span>
      </div>

      <div className="flex gap-6">
        {/* 테이블 */}
        <div className="flex-1 card-elevated overflow-x-auto">
          <table className="erp-table">
            <thead>
              <tr>
                <th className="text-left">코드</th>
                <th className="text-left">법인명</th>
                <th className="text-left">KR 표기</th>
                <th className="text-center">국가</th>
                <th className="text-center">유형</th>
                <th className="text-center">결제조건</th>
                <th className="text-left">브랜드</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(bp => (
                <tr
                  key={bp.bp_id}
                  className={`border-t cursor-pointer transition-colors ${
                    selectedBp?.bp_id === bp.bp_id ? 'bg-primary/5' : 'hover:bg-muted/30'
                  }`}
                  onClick={() => setSelectedBp(bp)}
                >
                  <td className="cell-mono">{bp.bp_id}</td>
                  <td className="">{bp.legal_name}</td>
                  <td className="font-medium">{bp.kr_display_name}</td>
                  <td className="text-center">
                    <span className={`badge-status ${
                      bp.country === 'KR' ? 'bg-blue-50 text-blue-700' :
                      bp.country === 'VN' ? 'bg-green-50 text-green-700' :
                      'badge-gray'
                    }`}>
                      {bp.country}
                    </span>
                  </td>
                  <td className="text-center">
                    <span className={`badge-status ${BP_TYPE_COLORS[bp.bp_type] ?? 'bg-gray-100'}`}>
                      {bp.bp_type === 'CUSTOMER' ? '고객' : '공장'}
                    </span>
                  </td>
                  <td className="text-center text-xs">{bp.payment_terms ?? '-'}</td>
                  <td className="">
                    <div className="flex gap-1">
                      {(bp.brands ?? []).map(b => (
                        <span key={b} className="px-1 py-0.5 rounded text-[10px] bg-muted">{b}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 상세 패널 */}
        {selectedBp && (
          <div className="w-80 space-y-4 shrink-0">
            <div className="card-elevated p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">거래선 상세</h3>
                <button onClick={() => setSelectedBp(null)} className="text-xs text-muted-foreground hover:text-foreground">닫기</button>
              </div>
              <div className="space-y-2 text-xs">
                <div><span className="text-muted-foreground">코드:</span> <span className="font-mono">{selectedBp.bp_id}</span></div>
                <div><span className="text-muted-foreground">법인명:</span> {selectedBp.legal_name}</div>
                <div><span className="text-muted-foreground">KR 표기:</span> <span className="font-medium">{selectedBp.kr_display_name}</span></div>
                {'vn_display_name' in selectedBp && selectedBp.vn_display_name && (
                  <div><span className="text-muted-foreground">VN 표기:</span> {selectedBp.vn_display_name}</div>
                )}
                <div><span className="text-muted-foreground">국가:</span> {selectedBp.country}</div>
                <div><span className="text-muted-foreground">유형:</span> {selectedBp.bp_type === 'CUSTOMER' ? '고객(SP)' : '공장'}</div>
                {'parent_bp_id' in selectedBp && selectedBp.parent_bp_id && (
                  <div><span className="text-muted-foreground">상위 그룹:</span> <span className="font-mono">{selectedBp.parent_bp_id}</span></div>
                )}
                {selectedBp.payment_terms && (
                  <div><span className="text-muted-foreground">결제조건:</span> {selectedBp.payment_terms}</div>
                )}
                {'factory_code' in selectedBp && selectedBp.factory_code && (
                  <div><span className="text-muted-foreground">공장코드:</span> <span className="font-mono">{selectedBp.factory_code}</span></div>
                )}
              </div>
            </div>

            {/* 연결 오더/미수금 요약 */}
            <div className="card-elevated p-4 space-y-2">
              <h3 className="text-sm font-semibold">연결 현황</h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">진행 오더</p>
                  <p className="text-lg font-bold">3건</p>
                </div>
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">미수금</p>
                  <p className="text-lg font-bold text-yellow-600">$12.3K</p>
                </div>
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">NC 이력</p>
                  <p className="text-lg font-bold">1건</p>
                </div>
                <div className="rounded bg-muted/30 p-2 text-center">
                  <p className="text-muted-foreground">최근 출하</p>
                  <p className="text-lg font-bold">04/10</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
