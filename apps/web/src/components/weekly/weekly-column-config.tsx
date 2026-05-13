'use client'

/**
 * 위클리 컬럼 설정 + 프리셋 — D09 §3.6 풀스펙 (2026-05-13 P2 보강)
 *
 * 지원:
 *  - visibleColumns (가시성 체크박스)
 *  - columnOrder (↑↓ 순서 변경, 고정 5컬럼은 항상 좌측 유지)
 *  - customColumns (VN 팀 커스텀 필드 — key/label/group)
 *  - filters (프리셋에 묶임)
 *  - 시스템/팀/개인 프리셋 + 저장/로드
 *  - 사용자별 마지막 뷰 자동 복원 (weekly_user_view_state)
 *
 * 데이터: weekly_view_presets / weekly_user_view_state / weekly_permission_groups
 */

import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Modal, Button } from '@solto/ui'
import { Settings2, Save, Check, ChevronUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  getWeeklyViewConfig,
  saveWeeklyViewState,
  saveWeeklyPreset,
} from '@/actions/weekly-config'

export interface ColumnDef {
  id: string
  label: string
  group: 'A' | 'B' | 'C' | 'D' | 'E' | 'F'
  groupLabel: string
  alwaysVisible?: boolean // 고정 컬럼 (5개)
}

// D09 §3.6a 기본 18개 + §3.6 확장 컬럼
export const WEEKLY_COLUMNS: ColumnDef[] = [
  // 고정 (5)
  { id: 'status', label: '상태', group: 'A', groupLabel: '식별', alwaysVisible: true },
  { id: 'brand', label: '브랜드', group: 'A', groupLabel: '식별', alwaysVisible: true },
  { id: 'sp_name', label: 'SP', group: 'A', groupLabel: '식별', alwaysVisible: true },
  { id: 'item_name', label: '아이템', group: 'A', groupLabel: '식별', alwaysVisible: true },
  { id: 'color_name', label: '컬러', group: 'A', groupLabel: '식별', alwaysVisible: true },
  { id: 'po_number', label: 'PO#', group: 'A', groupLabel: '식별' },
  { id: 'division', label: '구분', group: 'A', groupLabel: '식별' },
  { id: 'season', label: '시즌', group: 'A', groupLabel: '식별' },
  // 수량
  { id: 'order_qty_m', label: '오더 수량', group: 'B', groupLabel: '수량' },
  { id: 'shipped_qty_m', label: '출고 수량', group: 'B', groupLabel: '수량' },
  { id: 'open_qty_m', label: '잔여 수량', group: 'B', groupLabel: '수량' },
  // 가격
  { id: 'selling_price', label: 'Selling', group: 'C', groupLabel: '가격' },
  { id: 'buying_price', label: 'Buying', group: 'C', groupLabel: '가격' },
  // 일정
  { id: 'confirmed_xmill', label: '공장 납기', group: 'D', groupLabel: '일정' },
  { id: 'sp_request_date', label: 'SP 납기', group: 'D', groupLabel: '일정' },
  { id: 'po_received_date', label: 'PO 접수', group: 'D', groupLabel: '일정' },
  { id: 'actual_etd', label: '실출하', group: 'D', groupLabel: '일정' },
  // 문서
  { id: 'factory_name', label: '공장', group: 'E', groupLabel: '문서' },
  { id: 'ship_to_destination', label: '목적지', group: 'E', groupLabel: '문서' },
  { id: 'ship_mode', label: '운송', group: 'E', groupLabel: '문서' },
  { id: 'invoice_number', label: 'INV#', group: 'E', groupLabel: '문서' },
  { id: 'pi_issued', label: 'PI', group: 'E', groupLabel: '문서' },
  { id: 'stpo_number', label: 'STPO', group: 'E', groupLabel: '문서' },
  { id: 'bs_processed', label: 'B&S', group: 'E', groupLabel: '문서' },
  { id: 'ml_qty_m', label: 'ML', group: 'E', groupLabel: '문서' },
  // 품질/개발
  { id: 'development_status', label: '개발상태', group: 'F', groupLabel: '품질' },
  { id: 'physical_test_result', label: 'PHY TEST', group: 'F', groupLabel: '품질' },
  { id: 'chemical_test_result', label: 'CHE TEST', group: 'F', groupLabel: '품질' },
  { id: 'tc_number', label: 'TC#', group: 'F', groupLabel: '품질' },
]

const STICKY_ORDER = ['status', 'brand', 'sp_name', 'item_name', 'color_name']

export interface CustomColumn {
  key: string
  label: string
  group: string
}

interface PresetRow {
  preset_id: string
  preset_name: string
  scope: 'PRIVATE' | 'GROUP' | 'SYSTEM'
  brand: string | null
  visible_columns: string[]
  column_order: string[]
  custom_columns: CustomColumn[]
  filters: Record<string, string>
  is_default: boolean
}

export interface WeeklyConfigSnapshot {
  visibleColumns: string[]
  columnOrder: string[]
  customColumns: CustomColumn[]
  filters: Record<string, string>
}

interface Props {
  /** 현재 표시 컬럼 ID */
  visibleColumns: string[]
  /** 현재 컬럼 순서 (sticky 5 제외) */
  columnOrder: string[]
  customColumns: CustomColumn[]
  /** 현재 필터 상태 (브랜드/시즌/공장/SP/상태 등) */
  currentFilters: Record<string, string>
  onChange: (snapshot: WeeklyConfigSnapshot) => void
}

export function WeeklyColumnConfig({
  visibleColumns,
  columnOrder,
  customColumns,
  currentFilters,
  onChange,
}: Props) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [draftVisible, setDraftVisible] = useState<string[]>(visibleColumns)
  const [draftOrder, setDraftOrder] = useState<string[]>(columnOrder)
  const [draftCustom, setDraftCustom] = useState<CustomColumn[]>(customColumns)
  const [newCustomKey, setNewCustomKey] = useState('')
  const [newCustomLabel, setNewCustomLabel] = useState('')
  const [newCustomGroup, setNewCustomGroup] = useState<'A' | 'B' | 'C' | 'D' | 'E' | 'F'>('F')
  const [presetName, setPresetName] = useState('')
  const [presetScope, setPresetScope] = useState<'PRIVATE' | 'GROUP'>('PRIVATE')

  const configQ = useQuery({
    queryKey: ['weekly-config'],
    queryFn: async () => {
      const r = await getWeeklyViewConfig({})
      if (!r.success) throw new Error(r.error.message)
      return r.data as {
        state: {
          visible_columns?: string[]
          column_order?: string[]
          custom_columns?: CustomColumn[]
          filters?: Record<string, string>
        } | null
        presets: PresetRow[]
      }
    },
  })

  useEffect(() => {
    if (open) {
      setDraftVisible(visibleColumns)
      setDraftOrder(columnOrder)
      setDraftCustom(customColumns)
    }
  }, [open, visibleColumns, columnOrder, customColumns])

  // 초기 마운트 시 사용자 마지막 뷰 자동 복원
  useEffect(() => {
    if (!configQ.data?.state) return
    const s = configQ.data.state
    const next: WeeklyConfigSnapshot = {
      visibleColumns: Array.isArray(s.visible_columns) && s.visible_columns.length > 0 ? s.visible_columns : visibleColumns,
      columnOrder: Array.isArray(s.column_order) && s.column_order.length > 0 ? s.column_order : columnOrder,
      customColumns: Array.isArray(s.custom_columns) ? s.custom_columns : customColumns,
      filters: s.filters && typeof s.filters === 'object' ? s.filters : currentFilters,
    }
    onChange(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configQ.data?.state])

  const saveStateMut = useMutation({
    mutationFn: async (snap: WeeklyConfigSnapshot) => {
      const r = await saveWeeklyViewState({
        filters: snap.filters,
        columnOrder: snap.columnOrder,
        visibleColumns: snap.visibleColumns,
        customColumns: snap.customColumns,
      })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['weekly-config'] }),
    onError: (e: Error) => toast.error(e.message),
  })

  const savePresetMut = useMutation({
    mutationFn: async () => {
      if (!presetName.trim()) throw new Error('프리셋 이름을 입력하세요.')
      const r = await saveWeeklyPreset({
        presetName: presetName.trim(),
        scope: presetScope,
        filters: currentFilters,
        columnOrder: draftOrder,
        visibleColumns: draftVisible,
        customColumns: draftCustom,
      })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      toast.success('프리셋 저장됨')
      setPresetName('')
      qc.invalidateQueries({ queryKey: ['weekly-config'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const applyPreset = (p: PresetRow) => {
    const snap: WeeklyConfigSnapshot = {
      visibleColumns: p.visible_columns,
      columnOrder: p.column_order ?? [],
      customColumns: p.custom_columns ?? [],
      filters: p.filters ?? {},
    }
    onChange(snap)
    saveStateMut.mutate(snap)
    toast.success(`프리셋 "${p.preset_name}" 적용됨`)
  }

  const apply = () => {
    const snap: WeeklyConfigSnapshot = {
      visibleColumns: draftVisible,
      columnOrder: draftOrder,
      customColumns: draftCustom,
      filters: currentFilters,
    }
    onChange(snap)
    saveStateMut.mutate(snap)
    setOpen(false)
  }

  const toggle = (id: string) => {
    setDraftVisible((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))
  }

  // 컬럼 순서 변경 (sticky 5 제외)
  const move = (id: string, direction: -1 | 1) => {
    setDraftOrder((prev) => {
      const order = prev.length > 0 ? [...prev] : draftVisible.filter((v) => !STICKY_ORDER.includes(v))
      const idx = order.indexOf(id)
      if (idx === -1) {
        order.push(id)
        return order
      }
      const nextIdx = idx + direction
      if (nextIdx < 0 || nextIdx >= order.length) return order
      const tmp = order[idx]!
      order[idx] = order[nextIdx]!
      order[nextIdx] = tmp
      return order
    })
  }

  // 현재 draft에서 보이는 컬럼 (sticky 제외) — 순서대로
  const orderedVisible = (() => {
    const visibleNonSticky = draftVisible.filter((v) => !STICKY_ORDER.includes(v))
    if (draftOrder.length === 0) return visibleNonSticky
    const inOrder = draftOrder.filter((id) => visibleNonSticky.includes(id))
    const missing = visibleNonSticky.filter((id) => !inOrder.includes(id))
    return [...inOrder, ...missing]
  })()

  const addCustom = () => {
    if (!newCustomKey.trim() || !newCustomLabel.trim()) {
      toast.error('키와 라벨을 모두 입력하세요.')
      return
    }
    if (draftCustom.some((c) => c.key === newCustomKey.trim())) {
      toast.error('이미 존재하는 키입니다.')
      return
    }
    setDraftCustom((d) => [...d, { key: newCustomKey.trim(), label: newCustomLabel.trim(), group: newCustomGroup }])
    setNewCustomKey('')
    setNewCustomLabel('')
  }

  const removeCustom = (key: string) => {
    setDraftCustom((d) => d.filter((c) => c.key !== key))
    setDraftVisible((d) => d.filter((v) => v !== key))
    setDraftOrder((d) => d.filter((v) => v !== key))
  }

  const allColumns: ColumnDef[] = [
    ...WEEKLY_COLUMNS,
    ...draftCustom.map((c) => ({
      id: c.key,
      label: c.label,
      group: (c.group as ColumnDef['group']) ?? 'F',
      groupLabel: '커스텀',
    })),
  ]
  const groups = ['A', 'B', 'C', 'D', 'E', 'F'] as const

  return (
    <>
      <div className="flex items-center gap-2">
        <select
          value=""
          onChange={(e) => {
            const p = configQ.data?.presets.find((x) => x.preset_id === e.target.value)
            if (p) applyPreset(p)
          }}
          className="erp-select text-xs"
          title="프리셋 적용"
        >
          <option value="">프리셋 ▼</option>
          <optgroup label="시스템 기본">
            {configQ.data?.presets
              .filter((p) => p.scope === 'SYSTEM')
              .map((p) => (
                <option key={p.preset_id} value={p.preset_id}>
                  {p.preset_name}
                </option>
              ))}
          </optgroup>
          {(configQ.data?.presets?.filter((p) => p.scope === 'GROUP').length ?? 0) > 0 && (
            <optgroup label="팀 공유">
              {configQ.data?.presets
                .filter((p) => p.scope === 'GROUP')
                .map((p) => (
                  <option key={p.preset_id} value={p.preset_id}>
                    {p.preset_name}
                  </option>
                ))}
            </optgroup>
          )}
          {(configQ.data?.presets?.filter((p) => p.scope === 'PRIVATE').length ?? 0) > 0 && (
            <optgroup label="내 프리셋">
              {configQ.data?.presets
                .filter((p) => p.scope === 'PRIVATE')
                .map((p) => (
                  <option key={p.preset_id} value={p.preset_id}>
                    {p.preset_name}
                  </option>
                ))}
            </optgroup>
          )}
        </select>
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <Settings2 className="size-3" /> 컬럼 설정
        </Button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="컬럼 설정" size="lg">
        <div className="p-6 space-y-4">
          <p className="text-xs text-muted-foreground">
            🔒 고정 컬럼 5개(상태/브랜드/SP/아이템/컬러)는 항상 좌측에 표시되며 해제할 수 없습니다.
          </p>

          {/* 가시성 체크박스 — 그룹별 */}
          <section className="space-y-2">
            <h4 className="text-xs font-semibold">컬럼 가시성</h4>
            <div className="grid grid-cols-2 gap-4">
              {groups.map((g) => {
                const cols = allColumns.filter((c) => c.group === g)
                if (cols.length === 0) return null
                return (
                  <div key={g} className="space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase">
                      [{g}] {cols[0]?.groupLabel}
                    </p>
                    {cols.map((c) => (
                      <label
                        key={c.id}
                        className={`flex items-center gap-2 text-sm ${c.alwaysVisible ? 'opacity-60' : 'cursor-pointer'}`}
                      >
                        <input
                          type="checkbox"
                          checked={c.alwaysVisible || draftVisible.includes(c.id)}
                          disabled={c.alwaysVisible}
                          onChange={() => !c.alwaysVisible && toggle(c.id)}
                        />
                        <span>{c.label}</span>
                        {c.alwaysVisible && <span className="text-[10px] text-muted-foreground">🔒</span>}
                        {draftCustom.some((cc) => cc.key === c.id) && (
                          <button
                            type="button"
                            className="ml-auto text-muted-foreground hover:text-danger"
                            onClick={() => removeCustom(c.id)}
                            title="커스텀 컬럼 제거"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        )}
                      </label>
                    ))}
                  </div>
                )
              })}
            </div>
          </section>

          {/* 컬럼 순서 — ↑↓ 버튼으로 변경 (D09 §3.6 "드래그로 순서 변경" 단순화 버전) */}
          <section className="space-y-2 border-t pt-4">
            <h4 className="text-xs font-semibold">컬럼 순서 (좌측 고정 5개 다음 순서)</h4>
            <div className="space-y-1 max-h-[260px] overflow-auto border rounded p-2">
              {orderedVisible.length === 0 ? (
                <p className="text-xs text-muted-foreground p-2">표시 컬럼을 먼저 체크하세요.</p>
              ) : (
                orderedVisible.map((id, idx) => {
                  const def = allColumns.find((c) => c.id === id)
                  return (
                    <div
                      key={id}
                      className="flex items-center gap-2 text-xs py-1 px-2 rounded hover:bg-accent"
                    >
                      <span className="font-mono text-[10px] text-muted-foreground w-6">
                        {idx + 1}.
                      </span>
                      <span className="flex-1">{def?.label ?? id}</span>
                      <span className="text-[10px] text-muted-foreground">[{def?.group ?? '-'}]</span>
                      <button
                        type="button"
                        className="p-1 rounded hover:bg-background disabled:opacity-30"
                        disabled={idx === 0}
                        onClick={() => move(id, -1)}
                        title="위로"
                      >
                        <ChevronUp className="size-3" />
                      </button>
                      <button
                        type="button"
                        className="p-1 rounded hover:bg-background disabled:opacity-30"
                        disabled={idx === orderedVisible.length - 1}
                        onClick={() => move(id, 1)}
                        title="아래로"
                      >
                        <ChevronDown className="size-3" />
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </section>

          {/* 커스텀 컬럼 (VN 팀용) — D09 §3.6 "내 커스텀 필드 추가 섹션" */}
          <section className="space-y-2 border-t pt-4">
            <h4 className="text-xs font-semibold">내 커스텀 필드 (VN 팀용)</h4>
            {draftCustom.length > 0 && (
              <div className="space-y-1 mb-2">
                {draftCustom.map((c) => (
                  <div key={c.key} className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-[10px] text-muted-foreground">{c.key}</span>
                    <span>{c.label}</span>
                    <span className="text-[10px] text-muted-foreground">[{c.group}]</span>
                    <button
                      type="button"
                      className="ml-auto text-muted-foreground hover:text-danger"
                      onClick={() => removeCustom(c.key)}
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                value={newCustomKey}
                onChange={(e) => setNewCustomKey(e.target.value.replace(/[^a-z0-9_]/g, ''))}
                placeholder="key (예: vn_remark)"
                className="erp-input text-xs flex-1 font-mono"
              />
              <input
                value={newCustomLabel}
                onChange={(e) => setNewCustomLabel(e.target.value)}
                placeholder="라벨 (예: VN 비고)"
                className="erp-input text-xs flex-1"
              />
              <select
                value={newCustomGroup}
                onChange={(e) => setNewCustomGroup(e.target.value as 'A' | 'B' | 'C' | 'D' | 'E' | 'F')}
                className="erp-select text-xs"
              >
                {groups.map((g) => (
                  <option key={g} value={g}>
                    [{g}]
                  </option>
                ))}
              </select>
              <Button size="sm" variant="outline" onClick={addCustom}>
                <Plus className="size-3" /> 추가
              </Button>
            </div>
          </section>

          {/* 프리셋 저장 */}
          <section className="border-t pt-4 space-y-2">
            <h4 className="text-xs font-semibold">현재 설정을 프리셋으로 저장</h4>
            <p className="text-[10px] text-muted-foreground">
              현재 필터·가시성·순서·커스텀 컬럼이 함께 저장됩니다.
            </p>
            <div className="flex items-center gap-2">
              <input
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="프리셋 이름 (예: MK 출고 검토용)"
                className="erp-input flex-1 text-sm"
              />
              <select
                value={presetScope}
                onChange={(e) => setPresetScope(e.target.value as 'PRIVATE' | 'GROUP')}
                className="erp-select text-sm"
              >
                <option value="PRIVATE">개인용</option>
                <option value="GROUP">팀 공유</option>
              </select>
              <Button
                size="sm"
                onClick={() => savePresetMut.mutate()}
                disabled={savePresetMut.isPending || !presetName.trim()}
              >
                <Save className="size-3" /> 저장
              </Button>
            </div>
          </section>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={() => setOpen(false)}>
              취소
            </Button>
            <Button onClick={apply}>
              <Check className="size-4" /> 적용
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
