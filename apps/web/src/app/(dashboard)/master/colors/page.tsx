'use client'

/**
 * 컬러 관리 — D09 Screen M1.4 (컬러 variant 관리)
 * 참조: D04 §1 color_variants, color_variant_aliases
 *       S01 §3 컬러 체계, VNV-010(Jasmine 1,744행)
 */

import { useState, useMemo } from 'react'
import { MOCK_ITEM_DETAILS } from '@/lib/mock-data'

// 모든 아이템에서 컬러 목록 추출
const ALL_COLORS = MOCK_ITEM_DETAILS.flatMap(item =>
  item.colors.map(c => ({
    ...c,
    item_id: item.item_id,
    item_name: item.common_name,
    material_type: item.material_type,
  }))
)

export default function MasterColorsPage() {
  const [search, setSearch] = useState('')
  const [itemFilter, setItemFilter] = useState('전체')

  const itemOptions = ['전체', ...MOCK_ITEM_DETAILS.map(i => i.item_id)]

  const filtered = useMemo(() =>
    ALL_COLORS.filter(c => {
      if (itemFilter !== '전체' && c.item_id !== itemFilter) return false
      if (search) {
        const s = search.toLowerCase()
        return c.color_name.toLowerCase().includes(s) ||
          c.color_code.toLowerCase().includes(s) ||
          c.item_name.toLowerCase().includes(s)
      }
      return true
    }),
  [search, itemFilter])

  // 컬러별 그룹핑
  const colorGroups = useMemo(() => {
    const groups = new Map<string, typeof filtered>()
    for (const c of filtered) {
      const existing = groups.get(c.color_name) ?? []
      existing.push(c)
      groups.set(c.color_name, existing)
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [filtered])

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">컬러 마스터</h1>
        <div className="flex gap-2">
          <button className="erp-btn-primary">+ 컬러 추가</button>
          <button className="erp-btn-secondary">Excel 내보내기</button>
        </div>
      </div>

      {/* 요약 */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">전체 컬러 Variant</p>
          <p className="text-2xl font-bold">{ALL_COLORS.length}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">컬러명 종류</p>
          <p className="text-2xl font-bold">{new Set(ALL_COLORS.map(c => c.color_name)).size}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-sm text-muted-foreground">연결 아이템</p>
          <p className="text-2xl font-bold">{new Set(ALL_COLORS.map(c => c.item_id)).size}</p>
        </div>
      </div>

      {/* 필터 */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            placeholder="컬러명/코드/아이템 검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="erp-input w-full"
          />
        </div>
        <select value={itemFilter} onChange={e => setItemFilter(e.target.value)} className="erp-select">
          {itemOptions.map(i => <option key={i} value={i}>{i === '전체' ? '아이템' : MOCK_ITEM_DETAILS.find(d => d.item_id === i)?.common_name ?? i}</option>)}
        </select>
        <span className="text-xs text-muted-foreground ml-2">총 {filtered.length}건</span>
      </div>

      {/* 컬러 카드 뷰 */}
      <div className="space-y-4">
        {colorGroups.map(([colorName, colors]) => (
          <div key={colorName} className="card-elevated p-4">
            <div className="flex items-center gap-3 mb-3">
              <div
                className="w-8 h-8 rounded-full border-2 border-white shadow"
                style={{ backgroundColor: colors[0]?.hex ?? '#ccc' }}
              />
              <h3 className="font-semibold">{colorName}</h3>
              <span className="text-xs text-muted-foreground">{colors.length}개 아이템</span>
            </div>
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
              {colors.map((c, i) => (
                <div key={`${c.item_id}-${c.color_code}-${i}`} className="flex items-center gap-3 p-2 rounded bg-muted/30 text-xs">
                  <div
                    className="w-6 h-6 rounded border shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{c.item_name}</p>
                    <p className="text-muted-foreground font-mono">{c.color_code}</p>
                  </div>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                    c.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'
                  }`}>
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
