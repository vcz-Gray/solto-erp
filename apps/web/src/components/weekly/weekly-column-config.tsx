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
  updateWeeklyPreset,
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
  /** i18n 키 (namespace=weekly_config). 라벨 표시 시 t(labelKey, defaultLabel) 호출 */
  labelKey: string
  defaultLabel: string
  group: 'A' | 'B' | 'C' | 'D' | 'E' | 'F'
}

// D09 §3.6a 기본 18개 + §3.6 확장 컬럼 — 라벨은 i18n 으로 (weekly_config.col_*)
export const WEEKLY_COLUMNS: ColumnDef[] = [
  // 식별 (A)
  { id: 'status', labelKey: 'col_status', defaultLabel: '상태', group: 'A' },
  { id: 'brand', labelKey: 'col_brand', defaultLabel: '브랜드', group: 'A' },
  { id: 'sp_name', labelKey: 'col_sp', defaultLabel: 'SP', group: 'A' },
  { id: 'item_name', labelKey: 'col_item', defaultLabel: '아이템', group: 'A' },
  { id: 'color_name', labelKey: 'col_color', defaultLabel: '컬러', group: 'A' },
  { id: 'po_number', labelKey: 'col_po', defaultLabel: 'PO#', group: 'A' },
  { id: 'division', labelKey: 'col_division', defaultLabel: '구분', group: 'A' },
  { id: 'season', labelKey: 'col_season', defaultLabel: '시즌', group: 'A' },
  // 수량 (B)
  { id: 'order_qty_m', labelKey: 'col_order_qty', defaultLabel: '오더 수량', group: 'B' },
  { id: 'shipped_qty_m', labelKey: 'col_shipped_qty', defaultLabel: '출고 수량', group: 'B' },
  { id: 'open_qty_m', labelKey: 'col_open_qty', defaultLabel: '잔여 수량', group: 'B' },
  // 가격 (C)
  { id: 'selling_price', labelKey: 'col_selling', defaultLabel: 'Selling', group: 'C' },
  { id: 'buying_price', labelKey: 'col_buying', defaultLabel: 'Buying', group: 'C' },
  // 일정 (D)
  { id: 'confirmed_xmill', labelKey: 'col_factory_due', defaultLabel: '공장 납기', group: 'D' },
  { id: 'sp_request_date', labelKey: 'col_sp_due', defaultLabel: 'SP 납기', group: 'D' },
  { id: 'po_received_date', labelKey: 'col_po_received', defaultLabel: 'PO 접수', group: 'D' },
  { id: 'actual_etd', labelKey: 'col_actual_etd', defaultLabel: '실출하', group: 'D' },
  // 문서 (E)
  { id: 'factory_name', labelKey: 'col_factory', defaultLabel: '공장', group: 'E' },
  { id: 'ship_to_destination', labelKey: 'col_destination', defaultLabel: '목적지', group: 'E' },
  { id: 'ship_mode', labelKey: 'col_ship_mode', defaultLabel: '운송', group: 'E' },
  { id: 'invoice_number', labelKey: 'col_invoice', defaultLabel: 'INV#', group: 'E' },
  { id: 'pi_issued', labelKey: 'col_pi', defaultLabel: 'PI', group: 'E' },
  { id: 'stpo_number', labelKey: 'col_stpo', defaultLabel: 'STPO', group: 'E' },
  { id: 'bs_processed', labelKey: 'col_bs', defaultLabel: 'B&S', group: 'E' },
  { id: 'ml_qty_m', labelKey: 'col_ml', defaultLabel: 'ML', group: 'E' },
  // 품질·개발 (F)
  { id: 'development_status', labelKey: 'col_dev_status', defaultLabel: '개발상태', group: 'F' },
  { id: 'physical_test_result', labelKey: 'col_phy_test', defaultLabel: 'PHY TEST', group: 'F' },
  { id: 'chemical_test_result', labelKey: 'col_che_test', defaultLabel: 'CHE TEST', group: 'F' },
  { id: 'tc_number', labelKey: 'col_tc', defaultLabel: 'TC#', group: 'F' },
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
  sorting?: SortEntry[]
  filters: Record<string, string>
  is_default: boolean
}

export interface SortEntry {
  id: string
  desc: boolean
}

export interface WeeklyConfigSnapshot {
  visibleColumns: string[]
  columnOrder: string[]
  customColumns: CustomColumn[]
  pinnedColumns: string[]
  columnAggregations: Record<string, string>
  filters: Record<string, string>
  sorting: SortEntry[]
}

interface Props {
  visibleColumns: string[]
  columnOrder: string[]
  customColumns: CustomColumn[]
  pinnedColumns: string[]
  columnAggregations: Record<string, string>
  currentFilters: Record<string, string>
  /** 현재 활성 정렬 — useReactTable 의 sorting state */
  currentSorting: SortEntry[]
  onChange: (snapshot: WeeklyConfigSnapshot) => void
}

function SortableRow({
  id,
  index,
  label,
  group,
  isPinned,
  sortDir,
  onTogglePin,
  onCycleSort,
  labels,
}: {
  id: string
  index: number
  label: string
  group: string
  isPinned: boolean
  sortDir: 'asc' | 'desc' | null
  onTogglePin: () => void
  onCycleSort: () => void
  labels: {
    drag: string
    sortAsc: string
    sortDesc: string
    sortAdd: string
    pin: string
    unpin: string
  }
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
        title={labels.drag}
      >
        <GripVertical className="size-3" />
      </button>
      <span className="font-mono text-[10px] text-muted-foreground w-6">{index + 1}.</span>
      <span className="flex-1">{label}</span>
      <span className="text-[10px] text-muted-foreground">[{group}]</span>
      <button
        type="button"
        onClick={onCycleSort}
        className={`px-1 rounded text-[11px] hover:bg-background ${sortDir ? 'text-primary font-semibold' : 'text-muted-foreground'}`}
        title={sortDir === 'asc' ? labels.sortAsc : sortDir === 'desc' ? labels.sortDesc : labels.sortAdd}
      >
        {sortDir === 'asc' ? '↑' : sortDir === 'desc' ? '↓' : '↕'}
      </button>
      <button
        type="button"
        onClick={onTogglePin}
        className={`p-1 rounded hover:bg-background ${isPinned ? 'text-primary' : 'text-muted-foreground'}`}
        title={isPinned ? labels.unpin : labels.pin}
      >
        {isPinned ? <Pin className="size-3" /> : <PinOff className="size-3" />}
      </button>
    </div>
  )
}

function SortPriorityRow({
  id,
  index,
  label,
  desc,
  onFlip,
  onRemove,
  flipTitle,
  removeTitle,
  dragTitle,
}: {
  id: string
  index: number
  label: string
  desc: boolean
  onFlip: () => void
  onRemove: () => void
  flipTitle: string
  removeTitle: string
  dragTitle: string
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
      className="flex items-center gap-2 text-xs py-1 px-2 rounded border bg-card"
    >
      <button
        type="button"
        className="cursor-grab text-muted-foreground hover:text-foreground p-0.5"
        {...attributes}
        {...listeners}
        title={dragTitle}
      >
        <GripVertical className="size-3" />
      </button>
      <span className="font-mono text-[10px] text-muted-foreground w-4">{index + 1}</span>
      <span className="flex-1 truncate">{label}</span>
      <button
        type="button"
        onClick={onFlip}
        className="px-1 text-[11px] text-primary"
        title={flipTitle}
      >
        {desc ? '↓' : '↑'}
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="text-muted-foreground hover:text-danger"
        title={removeTitle}
      >
        <Trash2 className="size-3" />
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
  currentSorting,
  onChange,
}: Props) {
  const t = useT('weekly_config')
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [draftVisible, setDraftVisible] = useState<string[]>(visibleColumns)
  const [draftOrder, setDraftOrder] = useState<string[]>(columnOrder)
  const [draftCustom, setDraftCustom] = useState<CustomColumn[]>(customColumns)
  const [draftPinned, setDraftPinned] = useState<string[]>(pinnedColumns)
  const [draftSorting, setDraftSorting] = useState<SortEntry[]>(currentSorting)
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
          sorting?: SortEntry[]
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
      setDraftSorting(currentSorting)
    }
  }, [open, visibleColumns, columnOrder, customColumns, pinnedColumns, currentSorting])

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
      sorting: Array.isArray(s.sorting) ? s.sorting : currentSorting,
    }
    onChange(next)
    // 의도적: configQ.data?.state 가 도착할 때만 부모 상태 1회 복원. onChange/initial props 변화는 무시.
  }, [configQ.data?.state, onChange, visibleColumns, columnOrder, customColumns, pinnedColumns, columnAggregations, currentFilters, currentSorting])

  const saveStateMut = useMutation({
    mutationFn: async (snap: WeeklyConfigSnapshot) => {
      const r = await saveWeeklyViewState({
        filters: snap.filters,
        columnOrder: snap.columnOrder,
        visibleColumns: snap.visibleColumns,
        customColumns: snap.customColumns,
        pinnedColumns: snap.pinnedColumns,
        columnAggregations: snap.columnAggregations,
        sorting: snap.sorting,
      })
      if (!r.success) throw new Error(r.error.message)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['weekly-config'] }),
    onError: (e: Error) => toast.error(e.message),
  })

  /** 사용자가 편집/저장 가능한 프리셋 목록 (개인 + 같은 스코프 가시 자가소유) */
  const myPresets = (configQ.data?.presets ?? []).filter((p) => p.scope !== 'SYSTEM')

  const savePresetMut = useMutation({
    mutationFn: async () => {
      const name = presetName.trim()
      if (!name) throw new Error(t('preset_name_required', '프리셋 이름을 입력하세요.'))
      const existing = myPresets.find((p) => p.preset_name === name)
      if (existing) {
        const ok = window.confirm(
          t('confirm_overwrite', `기존 프리셋 "${name}"이(가) 변경됩니다. 계속할까요?`, { name }),
        )
        if (!ok) throw new Error('CANCELLED')
        const r = await updateWeeklyPreset({
          presetId: existing.preset_id,
          scope: presetScope,
          filters: currentFilters,
          columnOrder: draftOrder,
          visibleColumns: draftVisible,
          customColumns: draftCustom,
          pinnedColumns: draftPinned,
          columnAggregations,
          sorting: draftSorting,
        })
        if (!r.success) throw new Error(r.error.message)
        return { updated: true, name }
      }
      const r = await saveWeeklyPreset({
        presetName: name,
        scope: presetScope,
        filters: currentFilters,
        columnOrder: draftOrder,
        visibleColumns: draftVisible,
        customColumns: draftCustom,
        pinnedColumns: draftPinned,
        columnAggregations,
        sorting: draftSorting,
      })
      if (!r.success) throw new Error(r.error.message)
      return { updated: false, name }
    },
    onSuccess: (res) => {
      toast.success(
        res.updated
          ? t('preset_updated', `프리셋 "${res.name}" 업데이트됨`, { name: res.name })
          : t('preset_saved', `프리셋 "${res.name}" 저장됨`, { name: res.name }),
      )
      setPresetName('')
      qc.invalidateQueries({ queryKey: ['weekly-config'] })
    },
    onError: (e: Error) => {
      if (e.message === 'CANCELLED') return
      toast.error(e.message)
    },
  })

  const applyPreset = (p: PresetRow) => {
    const snap: WeeklyConfigSnapshot = {
      visibleColumns: p.visible_columns,
      columnOrder: p.column_order ?? [],
      customColumns: p.custom_columns ?? [],
      pinnedColumns: p.pinned_columns ?? [],
      columnAggregations: (p as { column_aggregations?: Record<string, string> }).column_aggregations ?? {},
      filters: p.filters ?? {},
      sorting: Array.isArray(p.sorting) ? p.sorting : [],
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
      sorting: draftSorting,
    }
    onChange(snap)
    saveStateMut.mutate(snap)
    setOpen(false)
  }

  // 정렬 cycle: 없음 → ASC → DESC → 없음
  const cycleSort = (id: string) => {
    setDraftSorting((prev) => {
      const idx = prev.findIndex((s) => s.id === id)
      if (idx < 0) return [...prev, { id, desc: false }]
      const current = prev[idx]!
      if (!current.desc) {
        const next = prev.slice()
        next[idx] = { id, desc: true }
        return next
      }
      return prev.filter((s) => s.id !== id)
    })
  }
  const sortDirOf = (id: string): 'asc' | 'desc' | null => {
    const s = draftSorting.find((x) => x.id === id)
    if (!s) return null
    return s.desc ? 'desc' : 'asc'
  }
  const flipSort = (id: string) => {
    setDraftSorting((prev) => prev.map((s) => (s.id === id ? { ...s, desc: !s.desc } : s)))
  }
  const removeSort = (id: string) => {
    setDraftSorting((prev) => prev.filter((s) => s.id !== id))
  }
  const onSortDragEnd = (e: DragEndEvent) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    setDraftSorting((prev) => {
      const oldIdx = prev.findIndex((s) => s.id === active.id)
      const newIdx = prev.findIndex((s) => s.id === over.id)
      if (oldIdx < 0 || newIdx < 0) return prev
      return arrayMove(prev, oldIdx, newIdx)
    })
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

  // 모든 컬럼 — i18n 라벨 해석 후 표시용 `label` 필드 합성
  type ResolvedColumn = ColumnDef & { label: string }
  const allColumns: ResolvedColumn[] = [
    ...WEEKLY_COLUMNS.map((c) => ({ ...c, label: t(c.labelKey, c.defaultLabel) })),
    ...draftCustom.map((c) => ({
      id: c.key,
      labelKey: '',
      defaultLabel: c.label,
      label: c.label,
      group: (c.group as ColumnDef['group']) ?? 'F',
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
          title={t('preset_apply_title', '프리셋 적용')}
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

          {/* 가시성 체크박스 — 카테고리별 카드 가로 배치 */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold">{t('section_visibility', '컬럼 가시성')}</h4>
              <div className="flex gap-1 text-[10px]">
                <button
                  type="button"
                  onClick={() => setDraftVisible(allColumns.map((c) => c.id))}
                  className="px-2 py-0.5 rounded border hover:bg-muted"
                >
                  {t('check_all', '전체 선택')}
                </button>
                <button
                  type="button"
                  onClick={() => setDraftVisible([])}
                  className="px-2 py-0.5 rounded border hover:bg-muted"
                >
                  {t('uncheck_all', '전체 해제')}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {groups.map((g) => {
                const cols = allColumns.filter((c) => c.group === g)
                if (cols.length === 0) return null
                const checkedCount = cols.filter((c) => draftVisible.includes(c.id)).length
                const allOn = checkedCount === cols.length
                const toggleGroup = () => {
                  if (allOn) {
                    setDraftVisible(draftVisible.filter((id) => !cols.some((c) => c.id === id)))
                  } else {
                    const next = new Set(draftVisible)
                    cols.forEach((c) => next.add(c.id))
                    setDraftVisible(Array.from(next))
                  }
                }
                return (
                  <div
                    key={g}
                    className="rounded-lg border bg-card flex flex-col"
                  >
                    <header className="flex items-center justify-between px-3 py-2 border-b bg-muted/30 rounded-t-lg">
                      <p className="text-xs font-semibold">{groupLabel(g)}</p>
                      <button
                        type="button"
                        onClick={toggleGroup}
                        className="text-[10px] text-muted-foreground hover:text-primary"
                        title={allOn ? t('group_uncheck', '그룹 해제') : t('group_check', '그룹 전체')}
                      >
                        {checkedCount}/{cols.length}
                      </button>
                    </header>
                    <div className="p-2 space-y-1.5">
                      {cols.map((c) => (
                        <label
                          key={c.id}
                          className="flex items-center gap-2 text-xs cursor-pointer hover:bg-muted/30 rounded px-1 py-0.5"
                        >
                          <input
                            type="checkbox"
                            checked={draftVisible.includes(c.id)}
                            onChange={() => toggle(c.id)}
                          />
                          <span className="truncate flex-1">{c.label}</span>
                          {draftCustom.some((cc) => cc.key === c.id) && (
                            <button
                              type="button"
                              className="text-muted-foreground hover:text-danger shrink-0"
                              onClick={(e) => {
                                e.preventDefault()
                                removeCustom(c.id)
                              }}
                              title={t('remove_custom', '커스텀 컬럼 제거')}
                            >
                              <Trash2 className="size-3" />
                            </button>
                          )}
                        </label>
                      ))}
                    </div>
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
                          group={groupLabel(def?.group ?? '-')}
                          isPinned={draftPinned.includes(id)}
                          sortDir={sortDirOf(id)}
                          onTogglePin={() => togglePin(id)}
                          onCycleSort={() => cycleSort(id)}
                          labels={{
                            drag: t('row_drag', '드래그로 순서 변경'),
                            sortAsc: t('sort_cycle_asc', '오름차순 — 클릭하면 내림차순'),
                            sortDesc: t('sort_cycle_desc', '내림차순 — 클릭하면 해제'),
                            sortAdd: t('sort_cycle_add', '정렬 추가'),
                            pin: t('pin_to_left', '좌측 고정'),
                            unpin: t('unpin', '고정 해제'),
                          }}
                        />
                      )
                    })}
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </section>

          {/* 정렬 우선순위 */}
          {draftSorting.length > 0 && (
            <section className="space-y-2 border-t pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold">
                  {t('section_sort_priority', '정렬 우선순위')}
                </h4>
                <button
                  type="button"
                  onClick={() => setDraftSorting([])}
                  className="text-[10px] text-muted-foreground hover:text-danger"
                >
                  {t('clear_all_sorts', '모두 해제')}
                </button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                {t(
                  'sort_priority_help',
                  '드래그로 우선순위 변경. 프리셋 저장 시 이 정렬도 함께 보존됩니다.',
                )}
              </p>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onSortDragEnd}>
                <SortableContext
                  items={draftSorting.map((s) => s.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-1">
                    {draftSorting.map((s, idx) => {
                      const def = allColumns.find((c) => c.id === s.id)
                      return (
                        <SortPriorityRow
                          key={s.id}
                          id={s.id}
                          index={idx}
                          label={def?.label ?? s.id}
                          desc={s.desc}
                          onFlip={() => flipSort(s.id)}
                          onRemove={() => removeSort(s.id)}
                          flipTitle={t('flip_direction', '방향 전환')}
                          removeTitle={t('remove_sort', '정렬 제거')}
                          dragTitle={t('row_drag', '드래그로 순서 변경')}
                        />
                      )
                    })}
                  </div>
                </SortableContext>
              </DndContext>
            </section>
          )}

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
              {t(
                'save_preset_help',
                '필터·가시성·순서·고정·정렬·커스텀 컬럼이 함께 저장됩니다. 기존 프리셋 이름 선택 시 덮어씁니다.',
              )}
            </p>
            <div className="flex items-center gap-2">
              <div className="flex-1 relative">
                <input
                  list="weekly-preset-names"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder={t(
                    'preset_name_placeholder',
                    '새 프리셋 이름 입력 또는 기존 선택 ▼',
                  )}
                  className="erp-input w-full text-sm"
                />
                <datalist id="weekly-preset-names">
                  {myPresets.map((p) => (
                    <option key={p.preset_id} value={p.preset_name}>
                      {p.scope === 'GROUP' ? '👥 ' : '👤 '}
                      {p.preset_name}
                    </option>
                  ))}
                </datalist>
              </div>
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
                <Save className="size-3" />{' '}
                {myPresets.some((p) => p.preset_name === presetName.trim())
                  ? t('overwrite', '덮어쓰기')
                  : t('save', '저장')}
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
