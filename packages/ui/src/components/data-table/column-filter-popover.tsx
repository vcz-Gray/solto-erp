'use client'

/**
 * 헤더별 Excel-style 필터 + 멀티 정렬 드롭다운
 *
 * - 정렬 ↑/↓ 토글 (멀티 정렬 누적). 같은 방향 다시 누르면 이 컬럼 정렬만 해제.
 * - 현재 활성 정렬 목록 + 드래그앤드롭으로 우선순위 변경
 * - 값 검색창 + 고유값 체크박스 필터
 *
 * INT-010 §2: "엑셀처럼 정렬/필터 가능하게"
 */

import * as React from 'react'
import { type Column, type Table as TanStackTable, type SortingState } from '@tanstack/react-table'
import { ChevronDown, GripVertical, Search, X } from 'lucide-react'
import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { cn } from '../../lib/utils'

export interface ColumnFilterLabels {
  sortAsc: string
  sortDesc: string
  clearSort: string
  activeSortHeading: string
  searchPlaceholder: string
  all: string
  empty: string
  blank: string
  only: string
  clear: string
  triggerAria: string
}

const DEFAULT_LABELS: ColumnFilterLabels = {
  sortAsc: '↑ 오름차순',
  sortDesc: '↓ 내림차순',
  clearSort: '한 번 더 눌러 해제',
  activeSortHeading: '정렬 순서 (드래그로 변경)',
  searchPlaceholder: '값 검색…',
  all: '(전체)',
  empty: '값 없음',
  blank: '(빈 값)',
  only: '단독',
  clear: '필터 해제',
  triggerAria: '필터 / 정렬',
}

export function ColumnFilterPopover<T>({
  column,
  table,
  label,
  labels = DEFAULT_LABELS,
}: {
  column: Column<T, unknown>
  table: TanStackTable<T>
  label?: string
  labels?: ColumnFilterLabels
}) {
  const [open, setOpen] = React.useState(false)
  const [q, setQ] = React.useState('')

  const facets = column.getFacetedUniqueValues()
  const currentFilter = column.getFilterValue() as string[] | undefined
  const sorted = column.getIsSorted()
  const sortingState = table.getState().sorting

  // 컬럼 meta 에 formatFilterValue 가 있으면 표시값 변환 (status 'DRAFT' → '초안' 등)
  const formatValue = (column.columnDef.meta as { formatFilterValue?: (v: unknown) => string } | undefined)
    ?.formatFilterValue

  // facets: Map<value, count>
  const sortedFacets = React.useMemo(() => {
    const arr = Array.from(facets.entries()).map(([v, c]) => {
      const display = v == null || v === ''
        ? labels.blank
        : (formatValue ? formatValue(v) : String(v))
      return [display || labels.blank, c as number, v] as [string, number, unknown]
    })
    const ql = q.toLowerCase()
    const filtered = ql ? arr.filter(([s]) => s.toLowerCase().includes(ql)) : arr
    filtered.sort((a, b) => a[0].localeCompare(b[0]))
    return filtered
  }, [facets, q, labels.blank, formatValue])

  const selectedSet = new Set(currentFilter ?? [])
  const allChecked = currentFilter == null || currentFilter.length === 0

  function toggleValue(raw: unknown) {
    const next = new Set(selectedSet)
    const key = raw == null || raw === '' ? '__BLANK__' : String(raw)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    column.setFilterValue(next.size === 0 ? undefined : Array.from(next))
  }

  function clearFilter() {
    column.setFilterValue(undefined)
  }

  function setOnly(raw: unknown) {
    const key = raw == null || raw === '' ? '__BLANK__' : String(raw)
    column.setFilterValue([key])
  }

  /** 멀티 정렬 토글 — 다른 컬럼 정렬 유지, 이 컬럼만 추가/방향변경/제거 */
  function toggleSortDir(desired: 'asc' | 'desc') {
    table.setSorting((prev: SortingState) => {
      const idx = prev.findIndex((s) => s.id === column.id)
      const current = idx >= 0 ? prev[idx] : null
      // 같은 방향 다시 클릭 → 이 컬럼만 제거
      if (current && current.desc === (desired === 'desc')) {
        return prev.filter((s) => s.id !== column.id)
      }
      // 추가 또는 방향 전환
      const entry = { id: column.id, desc: desired === 'desc' }
      if (idx >= 0) {
        const next = prev.slice()
        next[idx] = entry
        return next
      }
      return [...prev, entry]
    })
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'h-4 w-4 inline-flex items-center justify-center rounded hover:bg-muted shrink-0',
            (currentFilter?.length ?? 0) > 0 && 'text-primary bg-primary/10',
          )}
          onClick={(e) => e.stopPropagation()}
          aria-label={labels.triggerAria}
          title={labels.triggerAria}
        >
          <ChevronDown className="h-3 w-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-72 p-2 z-[180]"
        align="start"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-1 pb-2 border-b">
          <span className="text-xs font-medium truncate">{label ?? column.id}</span>
        </div>

        <div className="flex gap-1 py-2 text-xs">
          <button
            type="button"
            onClick={() => toggleSortDir('asc')}
            className={cn('flex-1 h-7 rounded border', sorted === 'asc' && 'bg-primary/10 border-primary')}
            title={sorted === 'asc' ? labels.clearSort : undefined}
          >
            {labels.sortAsc}
          </button>
          <button
            type="button"
            onClick={() => toggleSortDir('desc')}
            className={cn('flex-1 h-7 rounded border', sorted === 'desc' && 'bg-primary/10 border-primary')}
            title={sorted === 'desc' ? labels.clearSort : undefined}
          >
            {labels.sortDesc}
          </button>
        </div>

        {sortingState.length > 0 && (
          <SortPriorityList
            sortingState={sortingState}
            table={table}
            heading={labels.activeSortHeading}
          />
        )}

        <div className="relative mt-1">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={labels.searchPlaceholder}
            className="h-7 w-full rounded border pl-7 pr-2 text-xs"
          />
        </div>

        <div className="mt-1 max-h-56 overflow-y-auto border rounded">
          <label className="flex items-center gap-2 px-2 py-1 text-xs border-b hover:bg-muted/30 cursor-pointer">
            <input
              type="checkbox"
              checked={allChecked}
              onChange={clearFilter}
            />
            <span className="font-medium">{labels.all}</span>
          </label>
          {sortedFacets.length === 0 && (
            <p className="px-2 py-2 text-xs text-muted-foreground">{labels.empty}</p>
          )}
          {sortedFacets.map(([display, count, raw]) => {
            const key = raw == null || raw === '' ? '__BLANK__' : String(raw)
            const isChecked = allChecked || selectedSet.has(key)
            return (
              <label
                key={key}
                className="flex items-center gap-2 px-2 py-1 text-xs hover:bg-muted/30 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleValue(raw)}
                />
                <span className="flex-1 truncate">{display}</span>
                <span className="text-muted-foreground text-[10px]">{count}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setOnly(raw)
                  }}
                  className="opacity-0 group-hover:opacity-100 text-[10px] text-primary hover:underline shrink-0"
                  title={labels.only}
                >
                  {labels.only}
                </button>
              </label>
            )
          })}
        </div>

        {(currentFilter?.length ?? 0) > 0 && (
          <button
            type="button"
            onClick={clearFilter}
            className="mt-2 w-full text-xs text-danger hover:bg-red-50 rounded py-1"
          >
            {labels.clear}
          </button>
        )}
      </PopoverContent>
    </Popover>
  )
}

// ─────────────────────────────────────────────────────────────
// 활성 정렬 목록 (DnD 우선순위 재배치)
// ─────────────────────────────────────────────────────────────

function SortPriorityList<T>({
  sortingState,
  table,
  heading,
}: {
  sortingState: SortingState
  table: TanStackTable<T>
  heading: string
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    table.setSorting((prev: SortingState) => {
      const oldIndex = prev.findIndex((s) => s.id === active.id)
      const newIndex = prev.findIndex((s) => s.id === over.id)
      if (oldIndex < 0 || newIndex < 0) return prev
      return arrayMove(prev, oldIndex, newIndex)
    })
  }

  function colHeaderLabel(id: string): string {
    const col = table.getColumn(id)
    if (!col) return id
    const h = col.columnDef.header
    if (typeof h === 'string') return h
    return id
  }

  function flipDir(id: string) {
    table.setSorting((prev: SortingState) =>
      prev.map((s) => (s.id === id ? { ...s, desc: !s.desc } : s)),
    )
  }

  function removeFromSort(id: string) {
    table.setSorting((prev: SortingState) => prev.filter((s) => s.id !== id))
  }

  return (
    <div className="mt-1 border-t pt-2">
      <p className="text-[10px] text-muted-foreground px-1 pb-1">{heading}</p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext
          items={sortingState.map((s) => s.id)}
          strategy={verticalListSortingStrategy}
        >
          <ul className="space-y-0.5">
            {sortingState.map((s, idx) => (
              <SortPriorityItem
                key={s.id}
                id={s.id}
                index={idx + 1}
                label={colHeaderLabel(s.id)}
                desc={s.desc}
                onFlip={() => flipDir(s.id)}
                onRemove={() => removeFromSort(s.id)}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  )
}

function SortPriorityItem({
  id,
  index,
  label,
  desc,
  onFlip,
  onRemove,
}: {
  id: string
  index: number
  label: string
  desc: boolean
  onFlip: () => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  })
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }
  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-1 px-1.5 py-1 rounded border bg-card text-xs"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-muted-foreground/60 hover:text-foreground shrink-0"
        aria-label="Drag"
      >
        <GripVertical className="h-3 w-3" />
      </button>
      <span className="text-[10px] font-mono text-muted-foreground w-3">{index}</span>
      <span className="flex-1 truncate">{label}</span>
      <button
        type="button"
        onClick={onFlip}
        className="text-[10px] text-muted-foreground hover:text-primary px-1"
        title="방향 전환"
      >
        {desc ? '↓' : '↑'}
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="text-muted-foreground/60 hover:text-danger shrink-0"
        aria-label="Remove"
      >
        <X className="h-3 w-3" />
      </button>
    </li>
  )
}

/** 컬럼 정의에 자동 부착되는 filterFn — 체크박스 set 매칭 (`__BLANK__` = null/빈문자열) */
export function arrayIncludesFilterFn<TData>(
  row: { getValue: (id: string) => unknown },
  columnId: string,
  filterValue: string[] | undefined,
) {
  if (!filterValue || filterValue.length === 0) return true
  const v = row.getValue(columnId)
  const key = v == null || v === '' ? '__BLANK__' : String(v)
  return filterValue.includes(key)
}
