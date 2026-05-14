'use client'

/**
 * 위클리 컬럼 설정 + 프리셋 — D09 §3.6 풀스펙 (2026-05-13 P3)
 *
 * 변경 (P3):
 *  - 모든 컬럼 사용자 핀(좌측 sticky) 토글 가능 → pinnedColumns
 *  - 컬럼 순서 드래그&드롭 (@dnd-kit)
 *  - alwaysVisible 강제 제거 — 5개 식별 컬럼도 사용자가 풀 수 있음
 *  - 프리셋 저장/적용 시 pinned 포함
 */

import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Modal, Button } from '@solto/ui'
import { Settings2, Save, Check, Plus, Trash2, Pin, PinOff, GripVertical } from 'lucide-react'
import { toast } from 'sonner'
import {
  getWeeklyViewConfig,
  saveWeeklyViewState,
  saveWeeklyPreset,
} from '@/actions/weekly-config'
import { useT } from '@/i18n/use-t'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

export interface ColumnDef {
  id: string
  label: string
  group: 'A' | 'B' | 'C' | 'D' | 'E' | 'F'
  groupLabel: string
}

// D09 §3.6a 기본 18개 + §3.6 확장 컬럼
export const WEEKLY_COLUMNS: ColumnDef[] = [
  // 식별
  { id: 'status', label: '상태', group: 'A', groupLabel: '식별' },
  { id: 'brand', label: '브랜드', group: 'A', groupLabel: '식별' },
  { id: 'sp_name', label: 'SP', group: 'A', groupLabel: '식별' },
  { id: 'item_name', label: '아이템', group: 'A', groupLabel: '식별' },
  { id: 'color_name', label: '컬러', group: 'A', groupLabel: '식별' },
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
  pinned_columns?: string[]
  filters: Record<string, string>
  is_default: boolean
}

export interface WeeklyConfigSnapshot {
  visibleColumns: string[]
  columnOrder: string[]
  customColumns: CustomColumn[]
  pinnedColumns: string[]
  columnAggregations: Record<string, string>
  filters: Record<string, string>
}

interface Props {
  visibleColumns: string[]
  columnOrder: string[]
  customColumns: CustomColumn[]
  pinnedColumns: string[]
  columnAggregations: Record<string, string>
  currentFilters: Record<string, string>
  onChange: (snapshot: WeeklyConfigSnapshot) => void
}

function SortableRow({
  id,
  index,
  label,
  group,
  isPinned,
  onTogglePin,
}: {
  id: string
  index: number
  label: string
  group: string
  isPinned: boolean
  onTogglePin: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 text-xs py-1 px-2 rounded ${isPinned ? 'bg-accent/40' : 'hover:bg-accent'}`}
    >
      <button
        type="button"
        className="cursor-grab text-muted-foreground hover:text-foreground p-0.5"
        {...attributes}
        {...listeners}
        title="Drag to reorder"
      >
        <GripVertical className="size-3" />
      </button>
      <span className="font-mono text-[10px] text-muted-foreground w-6">{index + 1}.</span>
      <span className="flex-1">{label}</span>
      <span className="text-[10px] text-muted-foreground">[{group}]</span>
      <button
        type="button"
        onClick={onTogglePin}
        className={`p-1 rounded hover:bg-background ${isPinned ? 'text-primary' : 'text-muted-foreground'}`}
        title={isPinned ? 'Unpin' : 'Pin to left'}
      >
        {isPinned ? <Pin className="size-3" /> : <PinOff className="size-3" />}
      </button>
    </div>
  )
}

export function WeeklyColumnConfig({
  visibleColumns,
  columnOrder,
  customColumns,
  pinnedColumns,
  columnAggregations,
  currentFilters,
  onChange,
}: Props) {
  const t = useT('weekly_config')
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [draftVisible, setDraftVisible] = useState<string[]>(visibleColumns)
  const [draftOrder, setDraftOrder] = useState<string[]>(columnOrder)
  const [draftCustom, setDraftCustom] = useState<CustomColumn[]>(customColumns)
  const [draftPinned, setDraftPinned] = useState<string[]>(pinnedColumns)
  const [newCustomLabel, setNewCustomLabel] = useState('')
  const [newCustomGroup, setNewCustomGroup] = useState<'A' | 'B' | 'C' | 'D' | 'E' | 'F'>('F')
  const [presetName, setPresetName] = useState('')
  const [presetScope, setPresetScope] = useState<'PRIVATE' | 'GROUP'>('PRIVATE')

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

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
          pinned_columns?: string[]
          column_aggregations?: Record<string, string>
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
      setDraftPinned(pinnedColumns)
    }
  }, [open, visibleColumns, columnOrder, customColumns, pinnedColumns])

  // 초기 마운트 시 사용자 마지막 뷰 자동 복원
  useEffect(() => {
    if (!configQ.data?.state) return
    const s = configQ.data.state
    const next: WeeklyConfigSnapshot = {
      visibleColumns: Array.isArray(s.visible_columns) && s.visible_columns.length > 0 ? s.visible_columns : visibleColumns,
      columnOrder: Array.isArray(s.column_order) && s.column_order.length > 0 ? s.column_order : columnOrder,
      customColumns: Array.isArray(s.custom_columns) ? s.custom_columns : customColumns,
      pinnedColumns: Array.isArray(s.pinned_columns) ? s.pinned_columns : pinnedColumns,
      columnAggregations:
        s.column_aggregations && typeof s.column_aggregations === 'object'
          ? s.column_aggregations
          : columnAggregations,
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
        pinnedColumns: snap.pinnedColumns,
        columnAggregations: snap.columnAggregations,
      })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['weekly-config'] }),
    onError: (e: Error) => toast.error(e.message),
  })

  const savePresetMut = useMutation({
    mutationFn: async () => {
      if (!presetName.trim()) throw new Error(t('preset_name_required', '프리셋 이름을 입력하세요.'))
      const r = await saveWeeklyPreset({
        presetName: presetName.trim(),
        scope: presetScope,
        filters: currentFilters,
        columnOrder: draftOrder,
        visibleColumns: draftVisible,
        customColumns: draftCustom,
        pinnedColumns: draftPinned,
        columnAggregations,
      })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => {
      toast.success(t('preset_saved', '프리셋 저장됨'))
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
      pinnedColumns: p.pinned_columns ?? [],
      columnAggregations: (p as { column_aggregations?: Record<string, string> }).column_aggregations ?? {},
      filters: p.filters ?? {},
    }
    onChange(snap)
    saveStateMut.mutate(snap)
    toast.success(t('preset_applied', `프리셋 "${p.preset_name}" 적용됨`, { name: p.preset_name }))
  }

  const apply = () => {
    const snap: WeeklyConfigSnapshot = {
      visibleColumns: draftVisible,
      columnOrder: draftOrder,
      customColumns: draftCustom,
      pinnedColumns: draftPinned,
      columnAggregations,
      filters: currentFilters,
    }
    onChange(snap)
    saveStateMut.mutate(snap)
    setOpen(false)
  }

  const toggle = (id: string) => {
    setDraftVisible((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))
  }
  const togglePin = (id: string) => {
    setDraftPinned((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))
  }
  const removeCustom = (key: string) => {
    setDraftCustom((d) => d.filter((c) => c.key !== key))
    setDraftVisible((d) => d.filter((v) => v !== key))
    setDraftOrder((d) => d.filter((v) => v !== key))
    setDraftPinned((d) => d.filter((v) => v !== key))
  }
  const addCustom = () => {
    const label = newCustomLabel.trim()
    if (!label) {
      toast.error(t('custom_label_required', '라벨을 입력하세요.'))
      return
    }
    // auto-generate key from label (한글/특수문자 제거 + 충돌 시 -1/-2 suffix)
    const usedKeys = new Set(draftCustom.map((c) => c.key))
    let base = label
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 30)
    if (!base) base = 'custom_field'
    // Latin 변환 (한글 → romaja 미지원, 그냥 그대로 두고 prefix만 부여)
    if (!/^[a-z0-9_]+$/.test(base)) base = 'custom_' + Date.now().toString(36).slice(-6)
    let key = base
    let i = 1
    while (usedKeys.has(key)) key = `${base}_${i++}`
    setDraftCustom((d) => [...d, { key, label, group: newCustomGroup }])
    setNewCustomLabel('')
  }

  // visible 순서 계산: pinned 먼저 → 나머지는 draftOrder
  const orderedVisible = (() => {
    const visible = draftVisible.slice()
    const pinnedVisible = draftPinned.filter((p) => visible.includes(p))
    const others = visible.filter((v) => !pinnedVisible.includes(v))
    const ordered = draftOrder.length
      ? [...draftOrder.filter((id) => others.includes(id)), ...others.filter((id) => !draftOrder.includes(id))]
      : others
    return [...pinnedVisible, ...ordered]
  })()

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIdx = orderedVisible.indexOf(active.id as string)
    const newIdx = orderedVisible.indexOf(over.id as string)
    if (oldIdx === -1 || newIdx === -1) return
    const newOrder = arrayMove(orderedVisible, oldIdx, newIdx)
    // pinned는 newOrder에서 빼고 그대로 두기 (UI상 pinned가 항상 위쪽)
    const others = newOrder.filter((id) => !draftPinned.includes(id))
    setDraftOrder(others)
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
  const GROUP_LABELS: Record<string, string> = {
    A: t('group_identity', '식별'),
    B: t('group_qty', '수량'),
    C: t('group_price', '가격'),
    D: t('group_schedule', '일정'),
    E: t('group_document', '문서'),
    F: t('group_quality_custom', '품질·커스텀'),
  }
  const groupLabel = (g: string) => GROUP_LABELS[g] ?? g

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
          <option value="">{t('preset_dropdown', '프리셋 ▼')}</option>
          <optgroup label={t('preset_system', '시스템 기본')}>
            {configQ.data?.presets
              .filter((p) => p.scope === 'SYSTEM')
              .map((p) => (
                <option key={p.preset_id} value={p.preset_id}>
                  {p.preset_name}
                </option>
              ))}
          </optgroup>
          {(configQ.data?.presets?.filter((p) => p.scope === 'GROUP').length ?? 0) > 0 && (
            <optgroup label={t('preset_group', '팀 공유')}>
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
            <optgroup label={t('preset_private', '내 프리셋')}>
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
          <Settings2 className="size-3" /> {t('column_settings', '컬럼 설정')}
        </Button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t('column_settings', '컬럼 설정')} size="lg">
        <div className="p-6 space-y-4">
          <p className="text-xs text-muted-foreground">
            {t(
              'pin_drag_help',
              '컬럼별로 📌 핀을 눌러 좌측 고정 여부를 설정하세요. 순서는 드래그로 변경 가능합니다.',
            )}
          </p>

          {/* 가시성 체크박스 */}
          <section className="space-y-2">
            <h4 className="text-xs font-semibold">{t('section_visibility', '컬럼 가시성')}</h4>
            <div className="grid grid-cols-2 gap-4">
              {groups.map((g) => {
                const cols = allColumns.filter((c) => c.group === g)
                if (cols.length === 0) return null
                return (
                  <div key={g} className="space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {groupLabel(g)}
                    </p>
                    {cols.map((c) => (
                      <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draftVisible.includes(c.id)}
                          onChange={() => toggle(c.id)}
                        />
                        <span>{c.label}</span>
                        {draftCustom.some((cc) => cc.key === c.id) && (
                          <button
                            type="button"
                            className="ml-auto text-muted-foreground hover:text-danger"
                            onClick={() => removeCustom(c.id)}
                            title={t('remove_custom', '커스텀 컬럼 제거')}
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

          {/* 컬럼 순서 + 핀 — 드래그&드롭 */}
          <section className="space-y-2 border-t pt-4">
            <h4 className="text-xs font-semibold">{t('section_order_pin', '컬럼 순서 + 좌측 고정')}</h4>
            <p className="text-[10px] text-muted-foreground">
              {t(
                'pin_order_help',
                '핀이 활성화된 컬럼은 항상 최좌측에 모입니다. 핀 컬럼 간의 순서는 핀 토글 순서를 따릅니다.',
              )}
            </p>
            <div className="space-y-1 max-h-[300px] overflow-auto border rounded p-2">
              {orderedVisible.length === 0 ? (
                <p className="text-xs text-muted-foreground p-2">
                  {t('check_visible_first', '표시 컬럼을 먼저 체크하세요.')}
                </p>
              ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                  <SortableContext items={orderedVisible} strategy={verticalListSortingStrategy}>
                    {orderedVisible.map((id, idx) => {
                      const def = allColumns.find((c) => c.id === id)
                      return (
                        <SortableRow
                          key={id}
                          id={id}
                          index={idx}
                          label={def?.label ?? id}
                          group={def?.groupLabel ?? groupLabel(def?.group ?? '-')}
                          isPinned={draftPinned.includes(id)}
                          onTogglePin={() => togglePin(id)}
                        />
                      )
                    })}
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </section>

          {/* 커스텀 컬럼 */}
          <section className="space-y-2 border-t pt-4">
            <h4 className="text-xs font-semibold">{t('section_custom', '커스텀 필드')}</h4>
            <p className="text-[10px] text-muted-foreground">
              {t('custom_help', '위클리에 추가 컬럼을 만들어 행마다 값을 입력하세요.')}
            </p>
            {draftCustom.length > 0 && (
              <div className="space-y-1 mb-2">
                {draftCustom.map((c) => (
                  <div key={c.key} className="flex items-center gap-2 text-xs">
                    <span>{c.label}</span>
                    <span className="text-[10px] text-muted-foreground">— {groupLabel(c.group)}</span>
                    <span className="font-mono text-[10px] text-muted-foreground ml-2">{c.key}</span>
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
                value={newCustomLabel}
                onChange={(e) => setNewCustomLabel(e.target.value)}
                placeholder={t('custom_label_placeholder', '컬럼 이름 (예: 우선순위)')}
                className="erp-input text-xs flex-1"
              />
              <select
                value={newCustomGroup}
                onChange={(e) => setNewCustomGroup(e.target.value as 'A' | 'B' | 'C' | 'D' | 'E' | 'F')}
                className="erp-select text-xs"
              >
                {groups.map((g) => (
                  <option key={g} value={g}>
                    {groupLabel(g)}
                  </option>
                ))}
              </select>
              <Button size="sm" variant="outline" onClick={addCustom}>
                <Plus className="size-3" /> {t('add', '추가')}
              </Button>
            </div>
          </section>

          {/* 프리셋 저장 */}
          <section className="border-t pt-4 space-y-2">
            <h4 className="text-xs font-semibold">{t('section_save_preset', '현재 설정을 프리셋으로 저장')}</h4>
            <p className="text-[10px] text-muted-foreground">
              {t('save_preset_help', '필터·가시성·순서·고정·커스텀 컬럼이 함께 저장됩니다.')}
            </p>
            <div className="flex items-center gap-2">
              <input
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder={t('preset_name_placeholder', '프리셋 이름 (예: MK 출고 검토용)')}
                className="erp-input flex-1 text-sm"
              />
              <select
                value={presetScope}
                onChange={(e) => setPresetScope(e.target.value as 'PRIVATE' | 'GROUP')}
                className="erp-select text-sm"
              >
                <option value="PRIVATE">{t('scope_private', '개인용')}</option>
                <option value="GROUP">{t('scope_group', '팀 공유')}</option>
              </select>
              <Button
                size="sm"
                onClick={() => savePresetMut.mutate()}
                disabled={savePresetMut.isPending || !presetName.trim()}
              >
                <Save className="size-3" /> {t('save', '저장')}
              </Button>
            </div>
          </section>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('cancel', '취소')}
            </Button>
            <Button onClick={apply}>
              <Check className="size-4" /> {t('apply', '적용')}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
