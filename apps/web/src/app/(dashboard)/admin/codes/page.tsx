'use client'

/**
 * 코드 관리 (code_master) — D09 Screen 19
 * 참조: D04a code_master 18카테고리, D09 §19 좌측 카테고리 + 우측 코드
 *
 * ★ DB 연결 완료 — getCodeMaster Server Action 사용
 */

import { useState, useEffect } from 'react'
import { getCodeMaster } from '@/actions/master-data'
import { useAction } from '@/lib/use-action'
import type { Tables } from '@solto/supabase'
import { Loader2, Database } from 'lucide-react'

type CodeMasterRow = Tables<'code_master'>

const CATEGORY_LABELS: Record<string, string> = {
  BRAND: '브랜드', MATERIAL_TYPE: '소재 타입', ORDER_TYPE: '오더 타입',
  SHIPMENT_TYPE: '출하 유형', INVOICE_TYPE: '인보이스 유형',
  PAYMENT_TERMS: '결제 조건', NC_CODE: 'NC 코드', BP_TYPE: '거래선 유형',
  BP_LEVEL: '거래선 레벨', ALIAS_TYPE: 'Alias 유형', DIVISION: '구분',
  PRICE_LIST_TYPE: '가격 유형', INCOTERM: '인코텀', DEBIT_NOTE_TYPE: 'Debit Note 유형',
  TEST_CATEGORY: '테스트 카테고리', TEST_LAB: '테스트 랩', INSPECTOR_TYPE: '검사자 유형',
  MATERIAL_CODE_SYSTEM: 'Material Code 체계',
}

export default function CodesPage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  // 전체 코드 조회 (카테고리 필터 없이)
  const { data: allCodes, loading, error, execute } = useAction(getCodeMaster, {
    initialInput: {},
    autoFetch: true,
  })

  // 카테고리 목록 추출
  const categoryMap = new Map<string, CodeMasterRow[]>()
  for (const code of allCodes ?? []) {
    const arr = categoryMap.get(code.category) ?? []
    arr.push(code)
    categoryMap.set(code.category, arr)
  }
  const categories = Array.from(categoryMap.keys()).sort()

  // 첫 카테고리 자동 선택
  useEffect(() => {
    if (!selectedCategory && categories.length > 0) {
      setSelectedCategory(categories[0] ?? null)
    }
  }, [categories, selectedCategory])

  const currentCodes = selectedCategory ? (categoryMap.get(selectedCategory) ?? []) : []

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">코드 관리 (code_master)</h1>
          <p className="text-sm text-muted-foreground mt-0.5">18개 카테고리 룩업 코드를 관리합니다</p>
        </div>
      </div>

      {error && (
        <div className="card-elevated p-4 border-red-200 bg-red-50 text-red-700 text-sm">
          데이터 조회 실패: {error}
          <button onClick={() => execute({})} className="ml-2 underline">재시도</button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
          <span className="text-sm">코드 마스터 로딩...</span>
        </div>
      ) : (
        <div className="flex gap-5">
          {/* 좌측: 카테고리 목록 */}
          <div className="w-56 shrink-0">
            <div className="card-elevated">
              <div className="p-3 border-b">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">카테고리 ({categories.length})</p>
              </div>
              <div className="p-1 max-h-[calc(100vh-220px)] overflow-y-auto">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-colors ${
                      selectedCategory === cat
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-muted/60'
                    }`}
                  >
                    <span>{CATEGORY_LABELS[cat] ?? cat}</span>
                    <span className="badge-status badge-gray">{categoryMap.get(cat)?.length ?? 0}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 우측: 코드 목록 */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">
                {CATEGORY_LABELS[selectedCategory ?? ''] ?? selectedCategory}
                <span className="text-xs text-muted-foreground ml-2">({currentCodes.length}건)</span>
              </h2>
              <button className="erp-btn-primary">+ 코드 추가</button>
            </div>

            <div className="card-elevated overflow-hidden">
              {currentCodes.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Database className="h-8 w-8 mb-2 opacity-40" />
                  <p className="text-sm">카테고리를 선택하세요</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>코드</th>
                        <th>표시명</th>
                        <th>영문명</th>
                        <th className="text-center">순서</th>
                        <th className="text-center">활성</th>
                        <th>추가 데이터</th>
                        <th className="text-center">액션</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentCodes.map(code => (
                        <tr key={`${code.category}-${code.code}`}>
                          <td className="cell-mono font-medium">{code.code}</td>
                          <td className="font-medium">{code.label}</td>
                          <td className="text-muted-foreground">{code.label_en ?? '-'}</td>
                          <td className="text-center cell-mono">{code.sort_order}</td>
                          <td className="text-center">
                            <span className={`badge-status ${code.is_active ? 'badge-green' : 'badge-gray'}`}>
                              {code.is_active ? '활성' : '비활성'}
                            </span>
                          </td>
                          <td className="cell-mono text-muted-foreground text-[11px]">
                            {code.extra ? JSON.stringify(code.extra) : '-'}
                          </td>
                          <td className="text-center">
                            <button className="text-xs text-primary hover:underline mr-2">수정</button>
                            <button className="text-xs text-red-500 hover:underline">비활성</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <p className="text-xs text-muted-foreground mt-3">
              ※ 사용 중인 코드는 삭제할 수 없습니다 (비활성화만 가능). D04a: 18카테고리 통합 code_master.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
