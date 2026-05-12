'use client'

/**
 * 위클리 컬럼 설정 + 프리셋 — D09 §3.6 정합 (2026-05-13 P2)
 * 원천: D09 Screen 03 §3.6 (가시성 체크박스 + 프리셋 + 시스템/팀/개인 저장)
 *
 * 데이터: weekly_view_presets / weekly_user_view_state / weekly_permission_groups
 */

import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Modal, Button } from '@solto/ui'
import { Settings2, Save, Check } from 'lucide-react'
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

interface PresetRow {
  preset_id: string
  preset_name: string
  scope: 'PRIVATE' | 'GROUP' | 'SYSTEM'
  brand: string | null
  visible_columns: string[]
  is_default: boolean
  filters: Record<string, string>
}

interface Props {
  /** 현재 표시 컬럼 ID */
  visibleColumns: string[]
  onChange: (visible: string[]) => void
  /** 프리셋 적용 시 필터도 변경 */
  onPresetFilter?: (filters: Record<string, string>) => void
}

export function WeeklyColumnConfig({ visibleColumns, onChange, onPresetFilter }: Props) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string[]>(visibleColumns)
  const [presetName, setPresetName] = useState('')
  const [presetScope, setPresetScope] = useState<'PRIVATE' | 'GROUP'>('PRIVATE')

  const configQ = useQuery({
    queryKey: ['weekly-config'],
    queryFn: async () => {
      const r = await getWeeklyViewConfig({})
      if (!r.success) throw new Error(r.error.message)
      return r.data as { state: { visible_columns?: string[] } | null; presets: PresetRow[] }
    },
  })

  useEffect(() => {
    if (open) setDraft(visibleColumns)
  }, [open, visibleColumns])

  const saveStateMut = useMutation({
    mutationFn: async (visible: string[]) => {
      const r = await saveWeeklyViewState({
        filters: {},
        columnOrder: [],
        visibleColumns: visible,
        customColumns: [],
      })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      toast.success('컬럼 설정 저장됨')
      qc.invalidateQueries({ queryKey: ['weekly-config'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const savePresetMut = useMutation({
    mutationFn: async () => {
      if (!presetName.trim()) throw new Error('프리셋 이름을 입력하세요.')
      const r = await saveWeeklyPreset({
        presetName: presetName.trim(),
        scope: presetScope,
        filters: {},
        columnOrder: [],
        visibleColumns: draft,
        customColumns: [],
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
    onChange(p.visible_columns)
    if (onPresetFilter && p.filters) onPresetFilter(p.filters)
    toast.success(`프리셋 "${p.preset_name}" 적용됨`)
    saveStateMut.mutate(p.visible_columns)
  }

  const apply = () => {
    onChange(draft)
    saveStateMut.mutate(draft)
    setOpen(false)
  }

  const toggle = (id: string) => {
    setDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))
  }

  const groups = ['A', 'B', 'C', 'D', 'E', 'F'] as const

  return (
    <>
      {/* 프리셋 드롭다운 + 설정 버튼 */}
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

          <div className="grid grid-cols-2 gap-4">
            {groups.map((g) => {
              const cols = WEEKLY_COLUMNS.filter((c) => c.group === g)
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
                        checked={c.alwaysVisible || draft.includes(c.id)}
                        disabled={c.alwaysVisible}
                        onChange={() => !c.alwaysVisible && toggle(c.id)}
                      />
                      <span>{c.label}</span>
                      {c.alwaysVisible && <span className="text-[10px] text-muted-foreground">🔒</span>}
                    </label>
                  ))}
                </div>
              )
            })}
          </div>

          <div className="border-t pt-4 space-y-2">
            <p className="text-xs font-semibold">현재 설정을 프리셋으로 저장</p>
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
          </div>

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
