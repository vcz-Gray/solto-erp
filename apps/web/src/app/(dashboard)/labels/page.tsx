'use client'

/**
 * 라벨 관리 — D09 Screen M3.4
 * 참조: S06 §1.2 (Coach 라벨: FOB 단가 포함, 1시트 2라벨)
 *       S02 §6 (라벨 + submission form 세트)
 *       COD-002 (KS 라벨 양식), COD-003 (Coach 라벨)
 *       INT-005 MK개발 #3, Coach개발 #1
 */

import { useState, useMemo } from 'react'
import { MOCK_LABELS, MOCK_ITEM_DETAILS, MOCK_BUSINESS_PARTNERS, type MockLabel } from '@/lib/mock-data'
import { formatDate, formatCurrency } from '@solto/shared'

const BRAND_OPTIONS = ['전체', 'COACH', 'MK', 'KS'] as const

export default function LabelsPage() {
  const [brandFilter, setBrandFilter] = useState('전체')
  const [search, setSearch] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)

  // 생성 폼 상태
  const [formBrand, setFormBrand] = useState('COACH')
  const [formItemId, setFormItemId] = useState('')
  const [formColorCode, setFormColorCode] = useState('')
  const [formSeason, setFormSeason] = useState('FA FY27')
  const [formSp, setFormSp] = useState('')

  const filtered = useMemo(() =>
    MOCK_LABELS.filter(label => {
      if (brandFilter !== '전체' && label.brand !== brandFilter) return false
      if (search) {
        const s = search.toLowerCase()
        return label.item_name.toLowerCase().includes(s) ||
          label.color_name.toLowerCase().includes(s) ||
          label.sp_name.toLowerCase().includes(s) ||
          (label.cm_number ?? '').toLowerCase().includes(s)
      }
      return true
    }),
  [brandFilter, search])

  // 선택한 아이템의 컬러 목록
  const selectedItem = MOCK_ITEM_DETAILS.find(i => i.item_id === formItemId)
  const availableColors = selectedItem?.colors ?? []

  // SP 목록 (고객만)
  const customerSPs = MOCK_BUSINESS_PARTNERS.filter(bp => bp.bp_type === 'CUSTOMER')

  const handleGenerate = () => {
    if (!formItemId || !formColorCode || !formSp) {
      alert('아이템, 컬러, SP를 모두 선택해주세요')
      return
    }
    alert(`라벨 생성 (목업)\n브랜드: ${formBrand}\n아이템: ${selectedItem?.common_name}\n컬러: ${formColorCode}\n시즌: ${formSeason}\nSP: ${formSp}`)
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">라벨 관리</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className={`h-8 px-3 rounded text-xs ${
              showCreateForm ? 'bg-muted border' : 'bg-primary text-primary-foreground'
            }`}
          >
            {showCreateForm ? '폼 닫기' : '+ 라벨 생성'}
          </button>
          <button className="erp-btn-secondary">일괄 생성</button>
          <button className="erp-btn-secondary">이력</button>
        </div>
      </div>

      {/* 생성 폼 — D09 M3.4 */}
      {showCreateForm && (
        <div className="rounded-xl border bg-muted/10 p-6 space-y-4">
          <h3 className="text-sm font-semibold">라벨 생성</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">브랜드</label>
              <select
                value={formBrand}
                onChange={e => { setFormBrand(e.target.value); setFormItemId(''); setFormColorCode('') }}
                className="h-8 w-full rounded border bg-background px-2 text-sm"
              >
                <option value="COACH">Coach</option>
                <option value="MK">MK</option>
                <option value="KS">KS</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">아이템</label>
              <select
                value={formItemId}
                onChange={e => { setFormItemId(e.target.value); setFormColorCode('') }}
                className="h-8 w-full rounded border bg-background px-2 text-sm"
              >
                <option value="">선택...</option>
                {MOCK_ITEM_DETAILS.map(item => (
                  <option key={item.item_id} value={item.item_id}>{item.common_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">컬러</label>
              <select
                value={formColorCode}
                onChange={e => setFormColorCode(e.target.value)}
                className="h-8 w-full rounded border bg-background px-2 text-sm"
                disabled={!formItemId}
              >
                <option value="">선택...</option>
                {availableColors.map(c => (
                  <option key={c.color_code} value={c.color_code}>{c.color_name} ({c.color_code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">시즌</label>
              <select
                value={formSeason}
                onChange={e => setFormSeason(e.target.value)}
                className="h-8 w-full rounded border bg-background px-2 text-sm"
              >
                <option value="FA FY27">FA FY27</option>
                <option value="SP FY27">SP FY27</option>
                <option value="FA FY26">FA FY26</option>
                <option value="SP FY26">SP FY26</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">SP (거래선)</label>
              <select
                value={formSp}
                onChange={e => setFormSp(e.target.value)}
                className="h-8 w-full rounded border bg-background px-2 text-sm"
              >
                <option value="">선택...</option>
                {customerSPs.map(sp => (
                  <option key={sp.bp_id} value={sp.bp_id}>{sp.kr_display_name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 자동 채움 정보 */}
          {selectedItem && formColorCode && (
            <div className="rounded border bg-background p-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              {formBrand === 'COACH' && selectedItem.aliases.find(a => a.brand === 'COACH') && (
                <div><span className="text-muted-foreground">CM#:</span> <span className="font-mono font-medium">{selectedItem.aliases.find(a => a.brand === 'COACH')?.alias_name}</span></div>
              )}
              <div><span className="text-muted-foreground">P코드:</span> <span className="font-mono">{formColorCode}</span></div>
              <div><span className="text-muted-foreground">소재:</span> {selectedItem.material_type} {selectedItem.thickness_mm}mm</div>
              <div><span className="text-muted-foreground">폭:</span> {selectedItem.width_cm}cm</div>
              {formBrand === 'COACH' && (
                <div><span className="text-muted-foreground">FOB 단가:</span> <span className="font-medium">$10.20</span> (Coach 라벨에 포함)</div>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <button className="h-8 px-4 rounded border text-xs hover:bg-muted">미리보기</button>
            <button
              onClick={handleGenerate}
              className="h-8 px-4 rounded bg-primary text-primary-foreground text-xs"
            >
              PDF 생성
            </button>
            {formBrand === 'COACH' && (
              <button
                onClick={handleGenerate}
                className="h-8 px-4 rounded bg-blue-600 text-white text-xs"
              >
                라벨 + Submission 세트 생성
              </button>
            )}
          </div>

          <div className="text-xs text-muted-foreground space-y-1">
            <p>※ Coach 라벨 ≠ KS 라벨 (별도 양식, COD-002/003)</p>
            <p>※ Coach 라벨에 FOB 단가 포함 ($10.2)</p>
            <p>※ 1시트 2라벨 병렬 인쇄 구조</p>
          </div>
        </div>
      )}

      {/* 필터 */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            placeholder="아이템/컬러/SP/CM# 검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="erp-input w-full"
          />
        </div>
        <select value={brandFilter} onChange={e => setBrandFilter(e.target.value)} className="erp-select">
          {BRAND_OPTIONS.map(b => <option key={b} value={b}>{b === '전체' ? '브랜드' : b}</option>)}
        </select>
        <span className="text-xs text-muted-foreground ml-2">총 {filtered.length}건</span>
      </div>

      {/* 라벨 목록 테이블 */}
      <div className="card-elevated overflow-x-auto">
        <table className="erp-table">
          <thead>
            <tr>
              <th className="text-left">브랜드</th>
              <th className="text-left">아이템</th>
              <th className="text-left">컬러</th>
              <th className="text-center">시즌</th>
              <th className="text-left">SP</th>
              <th className="text-left">CM#</th>
              <th className="text-right">FOB</th>
              <th className="text-center">생성일</th>
              <th className="text-center">생성자</th>
              <th className="text-center">파일</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(label => (
              <tr key={label.id} className="">
                <td className="">
                  <span className={`badge-status ${
                    label.brand === 'COACH' ? 'badge-orange' :
                    label.brand === 'MK' ? 'badge-blue' :
                    'badge-pink'
                  }`}>
                    {label.brand}
                  </span>
                </td>
                <td className="">
                  <div>
                    <p className="font-medium">{label.item_name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{label.item_id}</p>
                  </div>
                </td>
                <td className="">
                  <div className="flex items-center gap-1.5">
                    <span>{label.color_name}</span>
                    <span className="text-xs text-muted-foreground font-mono">{label.color_code}</span>
                  </div>
                </td>
                <td className="text-center text-xs">{label.season}</td>
                <td className="">{label.sp_name}</td>
                <td className="cell-mono">{label.cm_number ?? '-'}</td>
                <td className="text-right cell-mono">
                  {label.fob_price ? formatCurrency(label.fob_price, 'USD') : '-'}
                </td>
                <td className="text-center text-xs">{formatDate(label.created_at)}</td>
                <td className="text-center text-xs">{label.created_by}</td>
                <td className="text-center">
                  <div className="flex gap-1 justify-center">
                    {label.pdf_url && (
                      <button className="px-1.5 py-0.5 rounded text-[10px] bg-blue-50 text-blue-600 hover:bg-blue-100">
                        라벨
                      </button>
                    )}
                    {label.submission_pdf_url && (
                      <button className="px-1.5 py-0.5 rounded text-[10px] bg-green-50 text-green-600 hover:bg-green-100">
                        Submission
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-muted-foreground">
        ※ 라벨 자동 생성: 통합 위클리 행 컨텍스트 메뉴 &gt; &quot;라벨 생성&quot; (D09 §3.8) 또는 이 화면에서 직접 생성
      </div>
    </div>
  )
}
