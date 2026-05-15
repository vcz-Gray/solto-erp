'use client'

/**
 * ErpDataTable — D10 §32 공통 데이터 테이블 표준
 *
 * MVP 기능:
 *   ✓ 정렬 (단일/다중 Shift+클릭)
 *   ✓ 글로벌 검색
 *   ✓ 컬럼 가시성 토글
 *   ✓ Sticky 좌측 컬럼
 *   ✓ 행 선택 + 벌크 액션 바
 *   ✓ 우클릭 컨텍스트 메뉴
 *   ✓ 호버 액션
 *   ✓ 빈 상태
 *   ✓ 셀 단위 조건부 클래스
 *   ✓ 권한 기반 컬럼 마스킹 (visibleFor)
 *   ✓ 페이지네이션 (regular / virtual)
 *   ✓ 컬럼별 필터 (text/number/date/boolean/multi-select)
 *
 * Phase 2+ 예정: 인라인 편집, 키보드 내비, 셀 복사/붙여넣기, Realtime, URL 동기화
 */

import * as React from 'react'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  type Row,
  type Table as TanStackTable,
  type ExpandedState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getExpandedRowModel,
  getFacetedUniqueValues,
  getFacetedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useQueryState, parseAsString } from 'nuqs'
import {
  DndContext,
  type DragOverEvent,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import {
  ArrowUp,
  ArrowDown,
  Settings2,
  Search,
  X,
  Inbox,
  Download,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { AGGREGATION_OPTIONS, computeAggregation, type AggregationType } from './aggregations'
import { ColumnFilterPopover } from './column-filter-popover'
import { Input } from '../ui/input'
import { Button } from '../ui/button'
import { Checkbox } from '../ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu'
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
} from '../ui/context-menu'

// ============================================================
// Types
// ============================================================

export interface UserContext {
  role?: string
  allowedBrands?: string[]
  canViewMargin?: boolean
  canViewSellingPrice?: boolean
}

export interface ErpColumnMeta<T> {
  /** 표시 라벨 (헤더). string 또는 () => ReactNode */
  label?: string
  /** 필터 타입 */
  filterType?: 'text' | 'number' | 'date' | 'boolean' | 'multi-select'
  filterOptions?: { value: string; label: string }[]
  /** 권한 기반 가시성 — false 반환 시 컬럼 숨김 */
  visibleFor?: (ctx: UserContext) => boolean
  /** Sticky 컬럼 (좌측 고정) */
  sticky?: 'left'
  /** 셀 단위 조건부 className */
  cellClassName?: (row: T) => string
  /** 헤더 정렬 */
  align?: 'left' | 'center' | 'right'
  /** 너비 (CSS) */
  width?: string
  /** 다중 선택 옵션 라벨 (필터링 시) */
  toFilterText?: (row: T) => string
  /** 인라인 편집 가능 여부 — boolean 또는 (row, ctx) => boolean */
  editable?: boolean | ((row: T, ctx?: UserContext) => boolean)
  /** 편집 input 타입 */
  editType?: 'text' | 'number' | 'date'
  /** 셀 raw 값 추출 (편집 시 input 초기값) — 기본: accessorKey 값 */
  editValueGetter?: (row: T) => string | number | null
  /** 편집 input → 저장값 파싱 */
  editValueParser?: (raw: string) => unknown
  /** 헤더 필터 팝오버 값 표시 변환 (예: status 'DRAFT' → '초안') */
  formatFilterValue?: (v: unknown) => string
}

// ColumnDef에 meta 첨부
export type ErpColumnDef<T> = ColumnDef<T> & {
  meta?: ErpColumnMeta<T>
}

export interface ContextMenuItemDef<T> {
  label: string
  icon?: LucideIcon
  shortcut?: string
  onClick?: (rows: T[]) => void
  /** 활성 행 또는 선택된 행들에 대해 활성화 조건 */
  enabled?: (rows: T[]) => boolean
  divider?: never
}

export interface ContextMenuDivider {
  divider: true
  label?: never
  icon?: never
  onClick?: never
}

export type ContextMenuEntry<T> = ContextMenuItemDef<T> | ContextMenuDivider

export interface BulkAction<T> {
  label: string
  icon?: LucideIcon
  onClick: (rows: T[]) => void
  variant?: 'default' | 'destructive'
}

export interface ErpDataTableProps<T> {
  data: T[]
  columns: ErpColumnDef<T>[]

  /** 페이지네이션: 'virtual' = 가상 스크롤, {pageSize} = 일반, undefined = 모두 표시 */
  pagination?: 'virtual' | { pageSize?: number }

  /** 가상 스크롤 시 행 높이 */
  rowHeight?: number

  /** 행 클릭/더블클릭 */
  onRowClick?: (row: T) => void
  onRowDoubleClick?: (row: T) => void

  /** 우클릭 컨텍스트 메뉴 */
  contextMenu?: ContextMenuEntry<T>[]

  /** 벌크 액션 (체크박스 선택 시 활성) */
  bulkActions?: BulkAction<T>[]

  /** 행 선택 활성화 */
  enableRowSelection?: boolean

  /** 검색 활성화 */
  enableGlobalSearch?: boolean
  searchPlaceholder?: string

  /** 컬럼 설정 표시 */
  enableColumnVisibility?: boolean

  /** 권한 컨텍스트 — visibleFor 평가용 */
  userContext?: UserContext

  /** getRowId — 안정적 행 식별자 */
  getRowId?: (row: T, index: number) => string

  /** 행 단위 className */
  getRowClassName?: (row: T) => string

  /** 행 단위 inline style — CSS 변수(--row-bg 등) 주입용 */
  getRowStyle?: (row: T) => React.CSSProperties | undefined

  /** 빈 상태 */
  emptyState?: {
    icon?: LucideIcon
    title: string
    description?: string
  }

  /** 인라인 편집 핸들러 — 셀 저장 시 호출 (Promise — 실패하면 throw) */
  onCellEdit?: (row: T, columnKey: string, newValue: unknown) => Promise<void> | void

  /** 키보드 내비게이션 활성화 */
  enableKeyboardNav?: boolean

  /** URL 상태 동기화 (nuqs) — 검색/정렬을 URL 쿼리스트링과 양방향 바인딩 */
  urlSync?: boolean | string  // string이면 prefix (여러 테이블이 한 페이지에 있을 때)

  /** 컬럼 너비 드래그 리사이즈 */
  enableColumnResize?: boolean

  /** 컬럼 순서 DnD 변경 */
  enableColumnReorder?: boolean

  /** 셀 영역 선택 + Ctrl+C 복사 (TSV) */
  enableCellCopy?: boolean

  /** Excel 내보내기 — 활성 시 헤더 우측에 [Excel] 버튼 표시 */
  enableExcelExport?: boolean

  /** Excel 내보내기 파일명 (확장자 제외) */
  excelFilename?: string

  /** 로딩 중 — 빈 상태 대신 스켈레톤 표시 */
  isLoading?: boolean

  /**
   * 화면 내부에 맞춰 가상 스크롤만 사용 (페이지 스크롤 안 발생).
   * 부모 체인은 `flex flex-col` + `min-h-0` 이어야 함.
   *   <main flex-1 flex-col> ← layout.tsx
   *   <div flex-1 min-h-0 flex-col> ← layout.tsx inner
   *   <PageRoot flex-1 min-h-0 flex-col p-6 space-y-4> ← 각 페이지 root
   */
  fitToViewport?: boolean

  /** 컬럼별 집계 설정 — 없으면 합계 행 미표시 */
  aggregations?: Record<string, AggregationType>
  /** 집계 변경 핸들러 — 영속화 콜백 */
  onAggregationsChange?: (next: Record<string, AggregationType>) => void

  /** 컴팩트 디자인 */
  dense?: boolean

  /** 트리 모드 — sub-line 부모/자식 행 표시 (TanStack expanded row model). 부모 행은 children 을 통해 렌더링됨. */
  getSubRows?: (row: T) => T[] | undefined
  /** 트리 모드 기본 전체 펼침 (기본 true) */
  defaultExpandAll?: boolean

  /** 초기 멀티 정렬 상태 (프리셋/사용자 마지막 뷰에서 복원) */
  initialSorting?: SortingState
  /** 정렬 변경 콜백 — 외부에 persist 하려면 구독 */
  onSortingStateChange?: (next: SortingState) => void

  /**
   * 행별 sticky 셀 배경색 override.
   * 행 라벨 컬러 등으로 행 배경이 바뀐 경우 sticky 컬럼도 같이 색이 바뀌도록.
   * CSS color string 반환 (예: 'rgb(254 240 138)' 또는 'var(--row-label-yellow)').
   * undefined 반환 시 기본 (hsl(var(--card))) 사용.
   */
  getStickyRowBg?: (row: T) => string | undefined

  /**
   * 트리 거터 — 테이블 컬럼 외부, 좌측 sticky 영역.
   * 부모/자식 펼침 버튼·연결선·라인 번호 등을 컬럼 정렬을 깨지 않고 표시.
   * 컬럼이 아니므로 헤더/정렬/필터/리사이즈 영향 없음.
   */
  treeGutter?: {
    width?: number // 기본 28
    renderCell: (row: Row<T>) => React.ReactNode
  }

  /** 외부 컨테이너 className */
  className?: string

  /** 헤더 액션 영역 (좌측, 검색바 옆) */
  headerActions?: React.ReactNode

  /** 헤더 우측 추가 액션 영역 */
  headerExtra?: React.ReactNode

  /** 푸터 추가 정보 (집계 등) */
  footerExtra?: React.ReactNode

  /** i18n 라벨 (선택) */
  labels?: {
    search?: string
    columns?: string
    selected?: (n: number) => string
    rowCount?: (n: number) => string
    empty?: string
    page?: (current: number, total: number) => string
    prev?: string
    next?: string
    /** 헤더 컬럼 필터 팝오버 i18n */
    columnFilter?: {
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
    /** 집계(통계) 행 드롭다운 i18n */
    aggregation?: {
      selectTitle: string
      computePlaceholder: string
      groupCommon: string
      groupNumber: string
      groupDate: string
      groupBoolean: string
      /** 집계 타입 → 라벨 매핑 (생략 시 AGGREGATION_OPTIONS 의 영문 label 사용) */
      typeLabels?: Partial<Record<AggregationType, string>>
    }
  }
}

// ============================================================
// Component
// ============================================================

type ColumnDropTarget = {
  overId: string
  edge: 'before' | 'after'
}

export function ErpDataTable<T>({
  data,
  columns,
  pagination,
  rowHeight = 36,
  onRowClick,
  onRowDoubleClick,
  contextMenu,
  bulkActions,
  enableRowSelection,
  enableGlobalSearch = true,
  searchPlaceholder,
  enableColumnVisibility = true,
  userContext,
  getRowId,
  getRowClassName,
  emptyState,
  onCellEdit,
  enableKeyboardNav,
  urlSync,
  enableColumnResize = true,
  enableColumnReorder = true,
  enableCellCopy,
  enableExcelExport,
  getRowStyle,
  excelFilename = 'export',
  isLoading = false,
  fitToViewport = false,
  aggregations,
  onAggregationsChange,
  dense,
  getSubRows,
  defaultExpandAll = true,
  initialSorting,
  onSortingStateChange,
  treeGutter,
  getStickyRowBg,
  className,
  headerActions,
  headerExtra,
  footerExtra,
  labels = {},
}: ErpDataTableProps<T>) {
  const dndContextId = React.useId()
  // URL prefix (urlSync=true일 때 빈 문자열, 문자열이면 그 값)
  const urlPrefix = typeof urlSync === 'string' ? `${urlSync}_` : ''
  const urlEnabled = !!urlSync

  // 검색만 URL 동기화 (정렬은 무한 루프 위험 있어 로컬 state)
  const [urlSearch, setUrlSearch] = useQueryState(`${urlPrefix}q`, parseAsString)
  const [localSearch, setLocalSearch] = React.useState('')
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting ?? [])
  // initialSorting 이 늦게(쿼리 응답 후) 들어오는 경우 1회 동기화 — 외부 sorting 콜백으로 인한 재반영은 무시
  const initialSortingSeededRef = React.useRef(false)
  React.useEffect(() => {
    if (initialSortingSeededRef.current) return
    if (initialSorting && initialSorting.length > 0) {
      initialSortingSeededRef.current = true
      setSorting(initialSorting)
    }
  }, [initialSorting])
  // 외부 구독자에게 변경 알림 (mount 시점의 빈 [] 는 skip)
  const isFirstSortingRef = React.useRef(true)
  React.useEffect(() => {
    if (isFirstSortingRef.current) {
      isFirstSortingRef.current = false
      return
    }
    onSortingStateChange?.(sorting)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorting])

  const globalFilter = urlEnabled ? (urlSearch ?? '') : localSearch
  const setGlobalFilter = (v: string | ((prev: string) => string)) => {
    const next = typeof v === 'function' ? v(globalFilter) : v
    if (urlEnabled) void setUrlSearch(next || null)
    else setLocalSearch(next)
  }

  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [columnSizing, setColumnSizing] = React.useState<Record<string, number>>({})
  const [columnOrder, setColumnOrder] = React.useState<string[]>([])
  const [columnDropTarget, setColumnDropTarget] = React.useState<ColumnDropTarget | null>(null)
  const [rowSelection, setRowSelection] = React.useState<Record<string, boolean>>({})

  // 활성 셀 (키보드 내비 + 편집)
  const [activeCell, setActiveCell] = React.useState<{ rowIndex: number; colIndex: number } | null>(null)
  const [editing, setEditing] = React.useState<{ rowIndex: number; colIndex: number } | null>(null)
  const tableRef = React.useRef<HTMLDivElement>(null)

  // 권한 마스킹 + meta.width → column.size 변환
  // (TanStack column.getSize()를 단일 폭 소스로 사용 — virtual/header/body 모두 일치)
  const maskedColumns = React.useMemo<ErpColumnDef<T>[]>(() => {
    const parsePx = (w?: string): number | undefined => {
      if (!w) return undefined
      const m = /^(\d+(?:\.\d+)?)(px)?$/.exec(w.trim())
      return m ? Number(m[1]) : undefined
    }
    const filtered = userContext
      ? columns.filter((col) => {
          const meta = col.meta as ErpColumnMeta<T> | undefined
          if (meta?.visibleFor) return meta.visibleFor(userContext)
          return true
        })
      : columns
    return filtered.map((col) => {
      const meta = col.meta as ErpColumnMeta<T> | undefined
      const px = parsePx(meta?.width)
      if (col.size != null || px == null) return col
      return { ...col, size: px }
    })
  }, [columns, userContext])

  // 선택 컬럼 자동 추가 (size 명시 — virtual 모드에서 column.getSize() 사용)
  const finalColumns = React.useMemo<ErpColumnDef<T>[]>(() => {
    if (!enableRowSelection) return maskedColumns
    const selectionCol: ErpColumnDef<T> = {
      id: '__select',
      size: 44,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
          aria-label="Select all"
          className="translate-y-[2px]"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          aria-label="Select row"
          // 셀 onClick이 토글 처리 — Checkbox 자체 onCheckedChange는 비활성
          tabIndex={-1}
          className="translate-y-[2px] pointer-events-none"
        />
      ),
      meta: { sticky: 'left', width: '44px', align: 'center' },
    }
    return [selectionCol, ...maskedColumns]
  }, [maskedColumns, enableRowSelection])

  // 트리(sub-line) 확장 상태 — getSubRows 가 주어진 경우만 활성
  const [expanded, setExpanded] = React.useState<ExpandedState>(
    getSubRows && defaultExpandAll ? true : {},
  )
  // 데이터에 새 행(부모/자식)이 추가되면 expanded=true 로 복원 (분할 직후 자동 노출)
  const totalRowCount = React.useMemo(() => {
    if (!getSubRows) return data.length
    let n = data.length
    for (const d of data) {
      const subs = getSubRows(d as T)
      if (subs) n += subs.length
    }
    return n
  }, [data, getSubRows])
  const prevTotalRef = React.useRef(totalRowCount)
  React.useEffect(() => {
    if (totalRowCount > prevTotalRef.current && getSubRows && defaultExpandAll) {
      setExpanded(true)
    }
    prevTotalRef.current = totalRowCount
  }, [totalRowCount, getSubRows, defaultExpandAll])

  const table = useReactTable({
    data,
    columns: finalColumns,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      columnSizing,
      columnOrder,
      rowSelection,
      globalFilter,
      ...(getSubRows ? { expanded } : {}),
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnSizingChange: setColumnSizing,
    onColumnOrderChange: setColumnOrder,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    onExpandedChange: setExpanded,
    getSubRows,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getExpandedRowModel: getSubRows ? getExpandedRowModel() : undefined,
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getPaginationRowModel:
      pagination && pagination !== 'virtual' ? getPaginationRowModel() : undefined,
    enableRowSelection,
    enableMultiSort: true,
    enableColumnResizing: enableColumnResize,
    columnResizeMode: 'onChange',
    defaultColumn: {
      size: 140,
      minSize: 50,
      maxSize: 1000,
      // Excel-style 헤더 필터: 값 키 배열 매칭. ColumnFilterPopover 가 이 형식으로 setFilterValue 호출.
      filterFn: (row, columnId, filterValue) => {
        if (!filterValue || !Array.isArray(filterValue) || filterValue.length === 0) return true
        const v = row.getValue(columnId)
        const key = v == null || v === '' ? '__BLANK__' : String(v)
        return (filterValue as string[]).includes(key)
      },
    },
    getRowId,
    initialState: {
      pagination: pagination && pagination !== 'virtual' ? { pageSize: pagination.pageSize ?? 50 } : undefined,
    },
  })

  const selectedRows = React.useMemo(
    () => table.getSelectedRowModel().rows.map((r) => r.original),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rowSelection, data],
  )

  const isVirtual = pagination === 'virtual'
  const rows = table.getRowModel().rows
  const visibleColumns = table.getVisibleLeafColumns()

  // Sticky 좌측 컬럼이 여러 개일 때 누적 left 오프셋 계산
  // (모두 left:0이면 겹침 — 각 컬럼의 left = 앞선 sticky 컬럼들의 width 합)
  // 트리 거터가 있으면 sticky 컬럼 시작점을 거터 너비만큼 오른쪽으로 밀어
  // 가로 스크롤 시 sticky 컬럼이 거터 뒤로 가려지지 않도록 함.
  const stickyLeftOffsets = React.useMemo<Record<string, number>>(() => {
    const map: Record<string, number> = {}
    let acc = treeGutter ? (treeGutter.width ?? 28) : 0
    for (const col of visibleColumns) {
      const meta = col.columnDef.meta as ErpColumnMeta<T> | undefined
      if (meta?.sticky === 'left') {
        map[col.id] = acc
        acc += col.getSize()
      }
    }
    return map
  }, [visibleColumns, columnSizing, treeGutter])

  // ── 키보드 내비게이션 ──────────────────────────────────────
  const moveActiveCell = React.useCallback(
    (deltaRow: number, deltaCol: number) => {
      setActiveCell((prev) => {
        if (!prev) return { rowIndex: 0, colIndex: 0 }
        const nextRow = Math.max(0, Math.min(rows.length - 1, prev.rowIndex + deltaRow))
        const nextCol = Math.max(0, Math.min(visibleColumns.length - 1, prev.colIndex + deltaCol))
        return { rowIndex: nextRow, colIndex: nextCol }
      })
    },
    [rows.length, visibleColumns.length],
  )

  const isCellEditable = React.useCallback(
    (rowIndex: number, colIndex: number): boolean => {
      if (!onCellEdit) return false
      const row = rows[rowIndex]
      const col = visibleColumns[colIndex]
      if (!row || !col) return false
      const meta = col.columnDef.meta as ErpColumnMeta<T> | undefined
      if (!meta?.editable) return false
      if (typeof meta.editable === 'function') return meta.editable(row.original, userContext)
      return Boolean(meta.editable)
    },
    [onCellEdit, rows, visibleColumns, userContext],
  )

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!enableKeyboardNav) return
      if (editing) return // 편집 중에는 셀 input이 처리
      if (!activeCell) {
        if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault()
          setActiveCell({ rowIndex: 0, colIndex: 0 })
        }
        return
      }
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          moveActiveCell(1, 0)
          break
        case 'ArrowUp':
          e.preventDefault()
          moveActiveCell(-1, 0)
          break
        case 'ArrowLeft':
          e.preventDefault()
          moveActiveCell(0, -1)
          break
        case 'ArrowRight':
        case 'Tab':
          e.preventDefault()
          moveActiveCell(0, e.shiftKey ? -1 : 1)
          break
        case 'Enter':
        case 'F2':
          if (isCellEditable(activeCell.rowIndex, activeCell.colIndex)) {
            e.preventDefault()
            setEditing(activeCell)
          }
          break
      }
    },
    [activeCell, editing, enableKeyboardNav, moveActiveCell, isCellEditable],
  )

  // 키보드 내비 사용 시: 현재 active row가 화면에 보이도록
  React.useEffect(() => {
    if (!activeCell || !enableKeyboardNav) return
    const cell = tableRef.current?.querySelector<HTMLElement>(
      `[data-cell-row="${activeCell.rowIndex}"][data-cell-col="${activeCell.colIndex}"]`,
    )
    cell?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [activeCell, enableKeyboardNav])

  // ── 셀 영역 선택 + Ctrl+C ──────────────────────────────────
  const [selection, setSelection] = React.useState<{
    start: { rowIndex: number; colIndex: number }
    end: { rowIndex: number; colIndex: number }
  } | null>(null)
  const isDraggingSelection = React.useRef(false)

  const handleCellMouseDown = React.useCallback(
    (rowIndex: number, colIndex: number, e: React.MouseEvent) => {
      if (!enableCellCopy) return
      if (e.button !== 0) return
      isDraggingSelection.current = true
      setSelection({ start: { rowIndex, colIndex }, end: { rowIndex, colIndex } })
    },
    [enableCellCopy],
  )

  const handleCellMouseEnter = React.useCallback(
    (rowIndex: number, colIndex: number) => {
      if (!enableCellCopy) return
      if (!isDraggingSelection.current) return
      setSelection((prev) => (prev ? { ...prev, end: { rowIndex, colIndex } } : null))
    },
    [enableCellCopy],
  )

  React.useEffect(() => {
    if (!enableCellCopy) return
    const onMouseUp = () => {
      isDraggingSelection.current = false
    }
    document.addEventListener('mouseup', onMouseUp)
    return () => document.removeEventListener('mouseup', onMouseUp)
  }, [enableCellCopy])

  // 셀이 현재 선택 영역에 포함되는지 (사각형 영역)
  const isCellInSelection = React.useCallback(
    (rowIndex: number, colIndex: number): boolean => {
      if (!selection) return false
      const r1 = Math.min(selection.start.rowIndex, selection.end.rowIndex)
      const r2 = Math.max(selection.start.rowIndex, selection.end.rowIndex)
      const c1 = Math.min(selection.start.colIndex, selection.end.colIndex)
      const c2 = Math.max(selection.start.colIndex, selection.end.colIndex)
      return rowIndex >= r1 && rowIndex <= r2 && colIndex >= c1 && colIndex <= c2
    },
    [selection],
  )

  // 선택 영역을 TSV로 변환 (Excel 호환)
  const buildTsvFromSelection = React.useCallback((): string | null => {
    if (!selection) return null
    const r1 = Math.min(selection.start.rowIndex, selection.end.rowIndex)
    const r2 = Math.max(selection.start.rowIndex, selection.end.rowIndex)
    const c1 = Math.min(selection.start.colIndex, selection.end.colIndex)
    const c2 = Math.max(selection.start.colIndex, selection.end.colIndex)
    const lines: string[] = []
    const allRows = table.getRowModel().rows
    const cols = table.getVisibleLeafColumns()
    for (let r = r1; r <= r2; r++) {
      const row = allRows[r]
      if (!row) continue
      const cells: string[] = []
      for (let c = c1; c <= c2; c++) {
        const col = cols[c]
        if (!col) continue
        // accessorKey 기반 raw 값
        const raw = (row.original as Record<string, unknown>)[col.id]
        cells.push(raw == null ? '' : String(raw))
      }
      lines.push(cells.join('\t'))
    }
    return lines.join('\n')
  }, [selection, table])

  // 키보드 Ctrl+C / ⌘+C
  React.useEffect(() => {
    if (!enableCellCopy) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selection) {
        const tsv = buildTsvFromSelection()
        if (tsv) {
          void navigator.clipboard.writeText(tsv)
          // 피드백 — 짧은 시각적 펄스 (사실상 토스트 자리)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enableCellCopy, selection, buildTsvFromSelection])

  // ── Excel 내보내기 (exceljs — 스타일 풀 지원, 솔토 weekly 원본 양식 매칭) ──
  const handleExcelExport = React.useCallback(async () => {
    const ExcelJS = (await import('exceljs')).default
    const cols = table.getVisibleLeafColumns().filter((c) => c.id !== '__select')
    const headers = cols.map((c) => {
      const meta = c.columnDef.meta as ErpColumnMeta<T> | undefined
      return meta?.label ?? String(c.columnDef.header ?? c.id)
    })
    const wb = new ExcelJS.Workbook()
    wb.creator = 'Solto ERP'
    wb.created = new Date()
    const ws = wb.addWorksheet('Weekly', {
      views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }],
    })

    // 컬럼 정의 + 너비 (셀 글자 기준 자동 산정, MIN 8 / MAX 50)
    const colWidths: number[] = []
    const sampleRows = table.getRowModel().rows.slice(0, 200)
    for (let i = 0; i < cols.length; i++) {
      const col = cols[i]!
      const hdr = headers[i]!
      let maxLen = hdr.length + 2
      for (const row of sampleRows) {
        const v = (row.original as Record<string, unknown>)[col.id]
        if (v == null) continue
        const len = String(v).length
        if (len > maxLen) maxLen = len
      }
      colWidths.push(Math.max(8, Math.min(50, maxLen + 2)))
    }
    ws.columns = cols.map((_, i) => ({ width: colWidths[i] }))

    // 헤더 행 — 솔토 weekly 원본 양식: #99CCFF 배경, 굵게, 가운데, 높이 42
    const headerRow = ws.addRow(headers)
    headerRow.height = 30
    headerRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF99CCFF' } }
      cell.font = { bold: true, size: 11, name: 'Malgun Gothic' }
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF808080' } },
        left: { style: 'thin', color: { argb: 'FF808080' } },
        bottom: { style: 'thin', color: { argb: 'FF808080' } },
        right: { style: 'thin', color: { argb: 'FF808080' } },
      }
    })

    // 본문 행
    for (const row of table.getRowModel().rows) {
      const values = cols.map((col) => {
        const raw = (row.original as Record<string, unknown>)[col.id]
        if (raw == null) return ''
        if (typeof raw === 'number') return raw
        if (typeof raw === 'string') return raw
        return String(raw)
      })
      const xlsxRow = ws.addRow(values)
      xlsxRow.height = 18
      xlsxRow.eachCell((cell, colNum) => {
        cell.font = { size: 10, name: 'Malgun Gothic' }
        cell.border = {
          top: { style: 'hair', color: { argb: 'FFCCCCCC' } },
          left: { style: 'hair', color: { argb: 'FFCCCCCC' } },
          bottom: { style: 'hair', color: { argb: 'FFCCCCCC' } },
          right: { style: 'hair', color: { argb: 'FFCCCCCC' } },
        }
        const meta = cols[colNum - 1]?.columnDef.meta as ErpColumnMeta<T> | undefined
        cell.alignment = {
          vertical: 'middle',
          horizontal: meta?.align === 'right' ? 'right' : meta?.align === 'center' ? 'center' : 'left',
        }
        if (typeof cell.value === 'number') {
          cell.numFmt = Number.isInteger(cell.value) ? '#,##0' : '#,##0.00'
        }
      })
    }

    // Blob → anchor 다운로드 (확장자 명시 보장)
    const buf = await wb.xlsx.writeBuffer()
    const blob = new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${excelFilename}_${new Date().toISOString().slice(0, 10)}.xlsx`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }, [table, excelFilename])

  // ── 컬럼 DnD ──────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleColumnDragEnd = React.useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event
      setColumnDropTarget(null)
      if (!over || active.id === over.id) return
      // 현재 visibleColumns 순서 기준으로 재배치
      const ids = visibleColumns.map((c) => c.id)
      const from = ids.indexOf(String(active.id))
      const to = ids.indexOf(String(over.id))
      if (from === -1 || to === -1) return
      const newOrder = arrayMove(ids, from, to)
      // sticky 컬럼 (선택, 좌측 고정) 은 항상 앞쪽 — 제외하고 정렬
      // 단순화: 사용자가 sticky 컬럼은 canReorder=false라 드래그 불가, 즉 newOrder 안전
      setColumnOrder(newOrder)
    },
    [visibleColumns],
  )

  const handleColumnDragOver = React.useCallback(
    (event: DragOverEvent) => {
      const { active, over } = event
      if (!over || active.id === over.id) {
        setColumnDropTarget(null)
        return
      }

      const ids = visibleColumns.map((c) => c.id)
      const from = ids.indexOf(String(active.id))
      const to = ids.indexOf(String(over.id))
      if (from === -1 || to === -1) {
        setColumnDropTarget(null)
        return
      }

      setColumnDropTarget({
        overId: String(over.id),
        edge: from < to ? 'after' : 'before',
      })
    },
    [visibleColumns],
  )

  const handleCellSave = React.useCallback(
    async (rowIndex: number, colIndex: number, newValue: unknown) => {
      if (!onCellEdit) return
      const row = rows[rowIndex]
      const col = visibleColumns[colIndex]
      if (!row || !col) return
      const colKey = col.id
      try {
        await onCellEdit(row.original, colKey, newValue)
      } catch (err) {
        console.error('[ErpDataTable] onCellEdit failed:', err)
      } finally {
        setEditing(null)
      }
    },
    [onCellEdit, rows, visibleColumns],
  )

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {/* 헤더 컨트롤 바 */}
      {(enableGlobalSearch || enableColumnVisibility || headerActions || headerExtra) && (
        <div className="flex flex-wrap items-center gap-2">
          {enableGlobalSearch && (
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder={searchPlaceholder ?? labels.search ?? 'Search...'}
                className="h-9 pl-8"
              />
            </div>
          )}

          {headerActions}

          <div className="flex-1" />

          {headerExtra}

          {enableExcelExport && (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExcelExport}>
              <Download className="h-3.5 w-3.5" />
              Excel
            </Button>
          )}

          {enableColumnVisibility && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Settings2 className="h-3.5 w-3.5" />
                  {labels.columns ?? 'Columns'}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 max-h-[400px] overflow-y-auto">
                <DropdownMenuLabel>{labels.columns ?? 'Toggle columns'}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {table
                  .getAllColumns()
                  .filter((col) => col.getCanHide())
                  .map((col) => {
                    const meta = col.columnDef.meta as ErpColumnMeta<T> | undefined
                    const label = meta?.label ?? col.id
                    return (
                      <DropdownMenuCheckboxItem
                        key={col.id}
                        checked={col.getIsVisible()}
                        onCheckedChange={(v) => col.toggleVisibility(!!v)}
                        onSelect={(e) => e.preventDefault()}
                      >
                        {label}
                      </DropdownMenuCheckboxItem>
                    )
                  })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}

      {/* 테이블 */}
      <div
        ref={tableRef}
        className={cn(
          'rounded-xl border bg-card overflow-hidden',
          enableKeyboardNav && 'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        )}
        tabIndex={enableKeyboardNav ? 0 : undefined}
        onKeyDown={enableKeyboardNav ? handleKeyDown : undefined}
      >
        <DndContext
          id={dndContextId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragOver={handleColumnDragOver}
          onDragEnd={handleColumnDragEnd}
          onDragCancel={() => setColumnDropTarget(null)}
        >
          <Body
            table={table}
            virtual={isVirtual}
            rowHeight={rowHeight}
            onRowClick={onRowClick}
            onRowDoubleClick={onRowDoubleClick}
            contextMenu={contextMenu}
            selectedRows={selectedRows}
            getRowClassName={getRowClassName}
            getRowStyle={getRowStyle}
            dense={dense}
            isLoading={isLoading}
            fitToViewport={fitToViewport}
            aggregations={aggregations}
            onAggregationsChange={onAggregationsChange}
            treeGutter={treeGutter}
            getStickyRowBg={getStickyRowBg}
            emptyState={emptyState}
            labels={labels}
            activeCell={activeCell}
            editing={editing}
            onCellActivate={(rowIndex, colIndex) => setActiveCell({ rowIndex, colIndex })}
            onCellEditStart={(rowIndex, colIndex) => {
              if (isCellEditable(rowIndex, colIndex)) {
                setActiveCell({ rowIndex, colIndex })
                setEditing({ rowIndex, colIndex })
              }
            }}
            onCellEditCancel={() => setEditing(null)}
            onCellEditSave={(rowIndex, colIndex, val) => handleCellSave(rowIndex, colIndex, val)}
            isCellInSelection={isCellInSelection}
            onCellMouseDown={handleCellMouseDown}
            onCellMouseEnter={handleCellMouseEnter}
            stickyLeftOffsets={stickyLeftOffsets}
            enableColumnResize={!!enableColumnResize}
            enableColumnReorder={!!enableColumnReorder}
            columnDropTarget={columnDropTarget}
          />
        </DndContext>
      </div>

      {/* 페이지네이션 (regular only) */}
      {pagination && pagination !== 'virtual' && rows.length > 0 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {labels.rowCount?.(table.getFilteredRowModel().rows.length) ??
              `${table.getFilteredRowModel().rows.length} rows`}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              {labels.prev ?? 'Prev'}
            </Button>
            <span className="px-2">
              {labels.page?.(
                table.getState().pagination.pageIndex + 1,
                table.getPageCount(),
              ) ?? `${table.getState().pagination.pageIndex + 1} / ${table.getPageCount()}`}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              {labels.next ?? 'Next'}
            </Button>
          </div>
        </div>
      )}

      {footerExtra}

      {/* 벌크 액션 바 */}
      {bulkActions && bulkActions.length > 0 && selectedRows.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg border bg-card p-2 shadow-sm">
          <span className="text-sm font-medium px-2">
            {labels.selected?.(selectedRows.length) ?? `${selectedRows.length} selected`}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setRowSelection({})}
            className="h-7 px-2"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
          <div className="flex-1" />
          {bulkActions.map((action, i) => (
            <Button
              key={i}
              variant={action.variant === 'destructive' ? 'destructive' : 'default'}
              size="sm"
              onClick={() => action.onClick(selectedRows)}
              className="gap-1.5"
            >
              {action.icon && <action.icon className="h-3.5 w-3.5" />}
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================
// Sub: Body — 단일 div-grid 렌더러 (virtual + 모든 기능 일원화)
// ============================================================

import type { Header } from '@tanstack/react-table'

interface BodyProps<T> {
  table: TanStackTable<T>
  virtual: boolean
  rowHeight: number
  onRowClick?: (row: T) => void
  onRowDoubleClick?: (row: T) => void
  contextMenu?: ContextMenuEntry<T>[]
  selectedRows: T[]
  getRowClassName?: (row: T) => string
  getRowStyle?: (row: T) => React.CSSProperties | undefined
  dense?: boolean
  emptyState?: { icon?: LucideIcon; title: string; description?: string }
  labels: ErpDataTableProps<T>['labels']
  activeCell?: { rowIndex: number; colIndex: number } | null
  editing?: { rowIndex: number; colIndex: number } | null
  onCellActivate: (rowIndex: number, colIndex: number) => void
  onCellEditStart: (rowIndex: number, colIndex: number) => void
  onCellEditCancel: () => void
  onCellEditSave: (rowIndex: number, colIndex: number, value: unknown) => void | Promise<void>
  isCellInSelection?: (rowIndex: number, colIndex: number) => boolean
  onCellMouseDown?: (rowIndex: number, colIndex: number, e: React.MouseEvent) => void
  onCellMouseEnter?: (rowIndex: number, colIndex: number) => void
  stickyLeftOffsets: Record<string, number>
  enableColumnResize: boolean
  enableColumnReorder: boolean
  columnDropTarget: ColumnDropTarget | null
  isLoading?: boolean
  fitToViewport?: boolean
  aggregations?: Record<string, AggregationType>
  onAggregationsChange?: (next: Record<string, AggregationType>) => void
  treeGutter?: {
    width?: number
    renderCell: (row: Row<T>) => React.ReactNode
  }
  getStickyRowBg?: (row: T) => string | undefined
}

function Body<T>({
  table,
  virtual,
  rowHeight,
  onRowClick,
  onRowDoubleClick,
  contextMenu,
  selectedRows,
  getRowClassName,
  getRowStyle,
  dense,
  emptyState,
  labels,
  activeCell,
  editing,
  onCellActivate,
  onCellEditStart,
  onCellEditCancel,
  onCellEditSave,
  isCellInSelection,
  onCellMouseDown,
  onCellMouseEnter,
  stickyLeftOffsets,
  enableColumnResize,
  enableColumnReorder,
  columnDropTarget,
  isLoading,
  fitToViewport,
  aggregations,
  onAggregationsChange,
  treeGutter,
  getStickyRowBg,
}: BodyProps<T>) {
  const parentRef = React.useRef<HTMLDivElement>(null)
  const rows = table.getRowModel().rows
  const totalWidth = table.getTotalSize()

  // fitToViewport: 스크롤 컨테이너의 상단(top) ~ 뷰포트 하단 사이로 height 동적 측정
  // — flex 체인이 부모 overflow-y-auto와 충돌하는 경우 대비.
  const [fitHeight, setFitHeight] = React.useState<number | null>(null)
  React.useLayoutEffect(() => {
    if (!fitToViewport) {
      setFitHeight(null)
      return
    }
    const el = parentRef.current
    if (!el) return
    const measure = () => {
      const rect = el.getBoundingClientRect()
      const available = window.innerHeight - rect.top - 16 // 하단 여백 16px
      setFitHeight(Math.max(200, available))
    }
    measure()
    const onResize = () => measure()
    window.addEventListener('resize', onResize)
    const ro = new ResizeObserver(measure)
    if (el.parentElement) ro.observe(el.parentElement)
    return () => {
      window.removeEventListener('resize', onResize)
      ro.disconnect()
    }
  }, [fitToViewport, rows.length])

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 12,
    enabled: virtual,
  })

  const renderHeader = () => {
    const headerGroups = table.getHeaderGroups()
    return (
      <div className="sticky top-0 z-30 bg-muted border-b" role="rowgroup">
        {headerGroups.map((hg) => (
          <SortableContext
            key={hg.id}
            items={hg.headers.map((h) => h.id)}
            strategy={horizontalListSortingStrategy}
          >
            <div className="flex" role="row" style={{ height: rowHeight, width: totalWidth, minWidth: '100%' }}>
              {hg.headers.map((header) => {
                const meta = header.column.columnDef.meta as ErpColumnMeta<T> | undefined
                const sticky = meta?.sticky === 'left'
                const canReorder =
                  enableColumnReorder && !sticky && !header.isPlaceholder && header.column.id !== '__select'
                const canResize = enableColumnResize && header.column.getCanResize()
                return (
                  <BodyHeaderCell
                    key={header.id}
                    header={header}
                    table={table}
                    canReorder={!!canReorder}
                    canResize={!!canResize}
                    stickyLeft={stickyLeftOffsets[header.column.id]}
                    dropTarget={columnDropTarget}
                    filterLabels={labels?.columnFilter}
                  />
                )
              })}
            </div>
          </SortableContext>
        ))}
      </div>
    )
  }

  const visibleLeafCols = table.getVisibleLeafColumns()
  const filteredRows = table.getFilteredRowModel().rows
  const renderSummaryRow = () => {
    // 집계 prop 없으면 합계 행 자체를 안 그림
    if (!aggregations) return null
    return (
      <div
        className="sticky top-[var(--erp-summary-top,36px)] z-20 flex border-b text-xs font-medium"
        role="row"
        style={{
          width: totalWidth,
          minWidth: '100%',
          height: dense ? 26 : 30,
          backgroundColor: 'rgb(241 245 249)', // slate-100 불투명 — 스크롤 시 뒤 데이터 비치는 문제 방지
        }}
      >
        {visibleLeafCols.map((col) => {
          const meta = col.columnDef.meta as ErpColumnMeta<T> | undefined
          const sticky = meta?.sticky === 'left'
          const w = col.getSize()
          const type = aggregations[col.id] ?? 'none'
          const accessorKey = (col.columnDef as { accessorKey?: string }).accessorKey ?? col.id
          const accessor = (row: unknown) => (row as Record<string, unknown>)[accessorKey]
          const { value } = computeAggregation(filteredRows.map((r) => r.original) as unknown[], accessor, type)
          return (
            <SummaryCell
              key={col.id}
              colId={col.id}
              width={w}
              sticky={sticky}
              stickyLeft={sticky ? stickyLeftOffsets[col.id] : undefined}
              align={meta?.align}
              type={type}
              value={value}
              labels={labels?.aggregation}
              onChange={
                onAggregationsChange
                  ? (next) => {
                      const updated = { ...(aggregations ?? {}) }
                      if (next === 'none') delete updated[col.id]
                      else updated[col.id] = next
                      onAggregationsChange(updated)
                    }
                  : undefined
              }
            />
          )
        })}
      </div>
    )
  }

  const renderRow = (row: Row<T>, rowIndex: number, virtualStyle?: React.CSSProperties) => {
    const customStyle = getRowStyle?.(row.original)
    const tr = (
      <div
        key={row.id}
        role="row"
        style={{ ...virtualStyle, ...(customStyle ?? {}) }}
        className={cn(
          'flex border-b transition-colors',
          row.getIsSelected() ? 'bg-primary/5' : 'hover:bg-muted/40',
          onRowClick && 'cursor-pointer',
          getRowClassName?.(row.original),
        )}
        onClick={onRowClick ? () => onRowClick(row.original) : undefined}
        onDoubleClick={onRowDoubleClick ? () => onRowDoubleClick(row.original) : undefined}
      >
        {row.getVisibleCells().map((cell, colIndex) => (
          <BodyCell
            key={cell.id}
            cell={cell}
            row={row}
            rowIndex={rowIndex}
            colIndex={colIndex}
            dense={dense}
            isActive={activeCell?.rowIndex === rowIndex && activeCell?.colIndex === colIndex}
            isEditing={editing?.rowIndex === rowIndex && editing?.colIndex === colIndex}
            inSelection={isCellInSelection?.(rowIndex, colIndex) ?? false}
            stickyLeft={stickyLeftOffsets[cell.column.id]}
            stickyBgOverride={getStickyRowBg?.(row.original)}
            onActivate={() => onCellActivate(rowIndex, colIndex)}
            onEditStart={() => onCellEditStart(rowIndex, colIndex)}
            onEditCancel={onCellEditCancel}
            onEditSave={(val) => onCellEditSave(rowIndex, colIndex, val)}
            onMouseDownCell={onCellMouseDown}
            onMouseEnterCell={onCellMouseEnter}
          />
        ))}
      </div>
    )

    if (!contextMenu || contextMenu.length === 0) return tr

    const targetRows = () => {
      if (selectedRows.length > 0 && selectedRows.includes(row.original)) {
        return selectedRows
      }
      return [row.original]
    }

    return (
      <ContextMenu key={row.id}>
        <ContextMenuTrigger asChild>{tr}</ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          {contextMenu.map((entry, i) => {
            if ('divider' in entry && entry.divider) {
              return <ContextMenuSeparator key={i} />
            }
            const item = entry as ContextMenuItemDef<T>
            const targets = targetRows()
            const enabled = item.enabled ? item.enabled(targets) : true
            return (
              <ContextMenuItem
                key={i}
                disabled={!enabled}
                onClick={() => item.onClick?.(targets)}
              >
                {item.icon && <item.icon className="mr-2 h-4 w-4" />}
                {item.label}
                {item.shortcut && <ContextMenuShortcut>{item.shortcut}</ContextMenuShortcut>}
              </ContextMenuItem>
            )
          })}
        </ContextMenuContent>
      </ContextMenu>
    )
  }

  if (rows.length === 0) {
    return (
      <div
        ref={parentRef}
        className="overflow-auto"
        style={fitToViewport ? { height: fitHeight ?? undefined } : undefined}
      >
        <div style={{ width: totalWidth, minWidth: '100%' }}>
          {renderHeader()}
          {renderSummaryRow()}
          {isLoading ? (
            <SkeletonRows columns={table.getVisibleLeafColumns()} dense={dense} rows={8} />
          ) : (
            <div className="text-center py-12 text-muted-foreground text-sm">
              <EmptyContent emptyState={emptyState} fallback={labels?.empty ?? 'No results'} />
            </div>
          )}
        </div>
      </div>
    )
  }

  const gutterW = treeGutter?.width ?? 28
  // 합계 행은 aggregations prop 만 있으면 무조건 그려짐 (renderSummaryRow 와 동일 규칙)
  const hasSummary = !!aggregations
  const summaryH = dense ? 26 : 30

  // 트리 거터 — 테이블 컬럼 외부 좌측 sticky 스트립
  const renderGutter = () => {
    if (!treeGutter) return null
    // 가상 모드: 동일한 vRow.start translateY로 위치
    if (virtual) {
      return (
        <div
          style={{
            position: 'sticky',
            left: 0,
            top: 0,
            width: gutterW,
            flexShrink: 0,
            zIndex: 32,
            background: 'hsl(var(--background))',
            borderRight: '1px solid hsl(var(--border))',
          }}
        >
          {/* 헤더 placeholder */}
          <div
            style={{
              position: 'sticky',
              top: 0,
              height: rowHeight,
              zIndex: 33,
              background: 'hsl(var(--muted))',
              borderBottom: '1px solid hsl(var(--border))',
            }}
          />
          {/* summary placeholder (요약 행이 있으면 동일 높이) */}
          {hasSummary ? (
            <div
              style={{
                position: 'sticky',
                top: rowHeight,
                height: summaryH,
                zIndex: 33,
                background: 'rgb(241 245 249)',
                borderBottom: '1px solid hsl(var(--border))',
              }}
            />
          ) : null}
          <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
            {virtualizer.getVirtualItems().map((vRow) => {
              const row = rows[vRow.index]
              if (!row) return null
              return (
                <div
                  key={row.id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: gutterW,
                    height: vRow.size,
                    transform: `translateY(${vRow.start}px)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {treeGutter.renderCell(row)}
                </div>
              )
            })}
          </div>
        </div>
      )
    }
    // 비가상 모드
    return (
      <div
        style={{
          position: 'sticky',
          left: 0,
          width: gutterW,
          flexShrink: 0,
          zIndex: 32,
          background: 'hsl(var(--background))',
          borderRight: '1px solid hsl(var(--border))',
        }}
      >
        <div
          style={{
            position: 'sticky',
            top: 0,
            height: rowHeight,
            zIndex: 33,
            background: 'hsl(var(--muted))',
            borderBottom: '1px solid hsl(var(--border))',
          }}
        />
        {hasSummary ? (
          <div
            style={{
              height: summaryH,
              background: 'rgb(241 245 249)',
              borderBottom: '1px solid hsl(var(--border))',
            }}
          />
        ) : null}
        {rows.map((row) => (
          <div
            key={row.id}
            style={{
              height: rowHeight,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {treeGutter.renderCell(row)}
          </div>
        ))}
      </div>
    )
  }

  if (virtual) {
    return (
      <div
        ref={parentRef}
        className="overflow-auto"
        style={
          fitToViewport
            ? { height: fitHeight ?? undefined }
            : { maxHeight: '70vh' }
        }
      >
        <div style={{ display: 'flex', width: totalWidth + (treeGutter ? gutterW : 0), minWidth: '100%' }}>
          {renderGutter()}
          <div style={{ width: totalWidth, minWidth: 0 }}>
            {renderHeader()}
            {renderSummaryRow()}
            <div role="rowgroup" style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
              {virtualizer.getVirtualItems().map((vRow) => {
                const row = rows[vRow.index]
                if (!row) return null
                return renderRow(row, vRow.index, {
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: vRow.size,
                  transform: `translateY(${vRow.start}px)`,
                })
              })}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={parentRef}
      className="overflow-auto"
      style={fitToViewport ? { height: fitHeight ?? undefined } : undefined}
    >
      <div style={{ display: 'flex', width: totalWidth + (treeGutter ? gutterW : 0), minWidth: '100%' }}>
        {renderGutter()}
        <div style={{ width: totalWidth, minWidth: 0 }}>
          {renderHeader()}
          {renderSummaryRow()}
          <div role="rowgroup">
            {rows.map((row, rowIndex) => renderRow(row, rowIndex))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// Sub: BodyHeaderCell (sortable + resizable + draggable)
// ============================================================

function BodyHeaderCell<T>({
  header,
  table,
  canReorder,
  canResize,
  stickyLeft,
  dropTarget,
  filterLabels,
}: {
  header: Header<T, unknown>
  table: TanStackTable<T>
  canReorder: boolean
  canResize: boolean
  stickyLeft?: number
  dropTarget: ColumnDropTarget | null
  filterLabels?: Parameters<typeof ColumnFilterPopover>[0]['labels']
}) {
  const meta = header.column.columnDef.meta as ErpColumnMeta<T> | undefined
  const sticky = meta?.sticky === 'left'
  const align = meta?.align ?? 'left'
  const sorted = header.column.getIsSorted()
  const canSort = header.column.getCanSort()
  const isResizing = header.column.getIsResizing()
  const width = header.getSize()
  const isDropTarget = dropTarget?.overId === header.id

  const sortable = useSortable({ id: header.id, disabled: !canReorder })
  const style: React.CSSProperties = {
    width,
    flex: `0 0 ${width}px`,
    transform: canReorder && sortable.transform ? CSS.Translate.toString(sortable.transform) : undefined,
    transition: sortable.transition,
    opacity: sortable.isDragging ? 0.5 : 1,
    position: sticky ? 'sticky' : 'relative',
    left: sticky ? (stickyLeft ?? 0) : undefined,
    zIndex: sticky ? 31 : 1,
    backgroundColor: sticky ? 'hsl(var(--muted))' : undefined,
  }

  return (
    <div
      ref={canReorder ? sortable.setNodeRef : undefined}
      role="columnheader"
      style={style}
      className={cn(
        'px-3 py-2 font-medium text-xs text-muted-foreground select-none whitespace-nowrap flex items-center gap-1 border-r last:border-r-0',
        isDropTarget && 'bg-primary/5',
        align === 'center' && 'justify-center',
        align === 'right' && 'justify-end',
      )}
    >
      {isDropTarget && (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1 bottom-1 w-0.5 rounded-full bg-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.18)]',
            dropTarget.edge === 'before' ? 'left-0' : 'right-0',
          )}
        />
      )}

      {header.isPlaceholder ? null : (
        <>
          {canReorder && (
            <button
              {...sortable.attributes}
              {...sortable.listeners}
              type="button"
              className="cursor-grab active:cursor-grabbing text-muted-foreground/40 hover:text-muted-foreground shrink-0"
              onClick={(e) => e.stopPropagation()}
              aria-label="Drag column"
            >
              <GripVertical className="h-3 w-3" />
            </button>
          )}
          <span
            {...(canReorder ? sortable.listeners : {})}
            className={cn(
              'inline-flex items-center gap-1 min-w-0 truncate',
              canReorder ? 'cursor-grab active:cursor-grabbing' : '',
            )}
          >
            <span className="truncate whitespace-nowrap">{flexRender(header.column.columnDef.header, header.getContext())}</span>
            {sorted === 'asc' ? (
              <ArrowUp className="h-3 w-3 shrink-0 text-primary" />
            ) : sorted === 'desc' ? (
              <ArrowDown className="h-3 w-3 shrink-0 text-primary" />
            ) : null}
          </span>
          {header.column.getCanFilter() && !header.column.id.startsWith('__') && (
            <ColumnFilterPopover
              column={header.column}
              table={table}
              label={typeof header.column.columnDef.header === 'string' ? header.column.columnDef.header : header.column.id}
              labels={filterLabels}
            />
          )}
        </>
      )}

      {canResize && (
        <div
          onMouseDown={header.getResizeHandler()}
          onTouchStart={header.getResizeHandler()}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'absolute right-0 top-0 h-full w-1 cursor-col-resize select-none touch-none',
            isResizing ? 'bg-primary' : 'bg-transparent hover:bg-primary/40',
          )}
        />
      )}
    </div>
  )
}

// ============================================================
// Sub: BodyCell (sticky + edit + selection + click)
// ============================================================

import type { Cell } from '@tanstack/react-table'

function BodyCell<T>({
  cell,
  row,
  rowIndex,
  colIndex,
  dense,
  isActive,
  isEditing,
  inSelection,
  stickyLeft,
  stickyBgOverride,
  onActivate,
  onEditStart,
  onEditCancel,
  onEditSave,
  onMouseDownCell,
  onMouseEnterCell,
}: {
  cell: Cell<T, unknown>
  row: Row<T>
  rowIndex: number
  colIndex: number
  dense?: boolean
  isActive: boolean
  isEditing: boolean
  inSelection: boolean
  stickyLeft?: number
  stickyBgOverride?: string
  onActivate: () => void
  onEditStart: () => void
  onEditCancel: () => void
  onEditSave: (value: unknown) => void | Promise<void>
  onMouseDownCell?: (rowIndex: number, colIndex: number, e: React.MouseEvent) => void
  onMouseEnterCell?: (rowIndex: number, colIndex: number) => void
}) {
  const meta = cell.column.columnDef.meta as ErpColumnMeta<T> | undefined
  const sticky = meta?.sticky === 'left'
  const align = meta?.align ?? 'left'
  const editable = !!meta?.editable
  const width = cell.column.getSize()
  const rawValue = (row.original as Record<string, unknown>)[cell.column.id]
  const titleStr = rawValue == null ? undefined : String(rawValue)
  // 체크박스/시스템 컬럼은 truncate span을 적용하지 않고 그대로 렌더 (인터랙션 보존)
  const isSystemCol = cell.column.id === '__select'

  // 인터랙티브 요소(체크박스/버튼/링크/입력) 위에서는 셀 click/mousedown 무시
  const isInteractive = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement
    return !!t.closest('button, input, a, select, textarea, [role="checkbox"], [role="button"]')
  }

  // sticky cell이면 row의 selected 상태에 맞춰 solid bg 적용 (cellClassName 위)
  // 행 라벨 컬러 등으로 override 가 주어지면 그 색 사용 (sticky 컬럼도 라벨 컬러 표시)
  const stickyBg = sticky
    ? row.getIsSelected()
      ? 'hsl(var(--primary) / 0.05)'
      : (stickyBgOverride ?? 'hsl(var(--card))')
    : undefined

  return (
    <div
      role="cell"
      data-cell-row={rowIndex}
      data-cell-col={colIndex}
      title={titleStr}
      style={{
        width,
        flex: `0 0 ${width}px`,
        position: sticky ? 'sticky' : 'relative',
        left: sticky ? (stickyLeft ?? 0) : undefined,
        zIndex: sticky ? 10 : 0,
        backgroundColor: stickyBg,
      }}
      className={cn(
        dense ? 'px-2 py-1' : 'px-3 py-2',
        'flex items-center whitespace-nowrap overflow-hidden border-r last:border-r-0',
        align === 'center' && 'justify-center',
        align === 'right' && 'justify-end',
        inSelection && 'bg-primary/10',
        isActive && 'ring-2 ring-inset ring-primary',
        sticky && 'erp-sticky-cell',
        meta?.cellClassName?.(row.original),
      )}
      onClick={(e) => {
        e.stopPropagation()
        // 시스템 컬럼(체크박스): 셀 어디를 클릭해도 행 선택 토글
        if (isSystemCol) {
          row.toggleSelected(!row.getIsSelected())
          return
        }
        if (isInteractive(e)) return
        onActivate()
        // editable 셀이면 클릭 한 번에 편집 모드 진입
        if (editable) onEditStart()
      }}
      onDoubleClick={(e) => {
        if (isSystemCol || isInteractive(e)) return
        if (editable) {
          e.stopPropagation()
          onEditStart()
        }
      }}
      onMouseDown={(e) => {
        if (isSystemCol || isInteractive(e)) return
        onMouseDownCell?.(rowIndex, colIndex, e)
      }}
      onMouseEnter={() => onMouseEnterCell?.(rowIndex, colIndex)}
    >
      {isEditing && meta ? (
        <EditableCellInput
          row={row.original}
          meta={meta}
          columnId={cell.column.id}
          onSave={onEditSave}
          onCancel={onEditCancel}
        />
      ) : isSystemCol ? (
        flexRender(cell.column.columnDef.cell, cell.getContext())
      ) : (
        <span
          className={cn(
            'truncate min-w-0',
            align === 'right' ? 'text-right ml-auto' : align === 'center' ? 'text-center mx-auto' : 'text-left',
          )}
        >
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </span>
      )}
    </div>
  )
}

// ============================================================
// Sub: Editable cell input
// ============================================================

function EditableCellInput<T>({
  row,
  meta,
  columnId,
  onSave,
  onCancel,
}: {
  row: T
  meta: ErpColumnMeta<T>
  columnId: string
  onSave: (newValue: unknown) => void | Promise<void>
  onCancel: () => void
}) {
  const initialValue = React.useMemo(() => {
    if (meta.editValueGetter) return meta.editValueGetter(row)
    const v = (row as Record<string, unknown>)[columnId]
    if (v == null) return ''
    return String(v)
  }, [row, meta, columnId])

  const [value, setValue] = React.useState<string>(String(initialValue ?? ''))
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const commitSave = React.useCallback(() => {
    // 값 변경 없으면 저장 호출 안 함 (불필요한 mutation/refetch/정렬 리셋 방지)
    if (value === String(initialValue ?? '')) {
      onCancel()
      return
    }
    const parsed = meta.editValueParser
      ? meta.editValueParser(value)
      : meta.editType === 'number'
        ? value === '' ? null : Number(value)
        : value
    void onSave(parsed)
  }, [value, initialValue, meta, onSave, onCancel])

  return (
    <input
      ref={inputRef}
      type={meta.editType === 'number' ? 'number' : meta.editType === 'date' ? 'date' : 'text'}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commitSave}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          commitSave()
        } else if (e.key === 'Escape') {
          e.preventDefault()
          onCancel()
        } else if (e.key === 'Tab') {
          e.preventDefault()
          commitSave()
        }
        e.stopPropagation()
      }}
      onClick={(e) => e.stopPropagation()}
      className="absolute inset-0 w-full h-full bg-background text-sm px-2 py-0 m-0 border-none outline-none ring-2 ring-primary ring-inset"
    />
  )
}

// ============================================================
// Sub: Empty state
// ============================================================

function EmptyContent({
  emptyState,
  fallback,
}: {
  emptyState?: { icon?: LucideIcon; title: string; description?: string }
  fallback: string
}) {
  if (!emptyState) {
    return <span>{fallback}</span>
  }
  const Icon = emptyState.icon ?? Inbox
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
      <Icon className="h-8 w-8 opacity-40" />
      <p className="text-sm font-medium">{emptyState.title}</p>
      {emptyState.description && (
        <p className="text-xs text-muted-foreground/80">{emptyState.description}</p>
      )}
    </div>
  )
}

// ============================================================
// Sub: Skeleton rows (loading 상태)
// ============================================================
function SkeletonRows({
  columns,
  dense,
  rows = 8,
}: {
  columns: { id: string; getSize: () => number }[]
  dense?: boolean
  rows?: number
}) {
  // 모든 컬럼 그대로 (시스템 컬럼 포함) — 헤더와 폭/정렬 일치 보장
  return (
    <div className="divide-y">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className="flex"
          style={{ height: dense ? 28 : 36 }}
        >
          {columns.map((col) => {
            const isSystem = col.id === '__select'
            const w = col.getSize()
            return (
              <div
                key={col.id}
                style={{ width: w, flex: `0 0 ${w}px` }}
                className={cn(
                  'flex items-center border-r last:border-r-0 overflow-hidden',
                  dense ? 'px-2 py-1' : 'px-3 py-2',
                )}
              >
                {!isSystem && (
                  <div
                    className="h-3 rounded bg-muted animate-pulse"
                    style={{ width: `${30 + ((rowIdx * 7 + col.id.charCodeAt(0)) % 50)}%` }}
                  />
                )}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

// ============================================================
// Sub: SummaryCell — 노션 스타일 집계 셀
// ============================================================
function SummaryCell({
  colId,
  width,
  sticky,
  stickyLeft,
  align,
  type,
  value,
  onChange,
  labels,
}: {
  colId: string
  width: number
  sticky?: boolean
  stickyLeft?: number
  align?: 'left' | 'right' | 'center'
  type: AggregationType
  value: string
  onChange?: (next: AggregationType) => void
  labels?: {
    selectTitle: string
    computePlaceholder: string
    groupCommon: string
    groupNumber: string
    groupDate: string
    groupBoolean: string
    typeLabels?: Partial<Record<AggregationType, string>>
  }
}) {
  const aggLabel = (t: AggregationType): string => {
    const override = labels?.typeLabels?.[t]
    if (override) return override
    return AGGREGATION_OPTIONS.find((o) => o.type === t)?.label ?? ''
  }
  const groupName = (g: 'common' | 'number' | 'date' | 'boolean'): string => {
    if (g === 'common') return labels?.groupCommon ?? 'Common'
    if (g === 'number') return labels?.groupNumber ?? 'Number'
    if (g === 'date') return labels?.groupDate ?? 'Date'
    return labels?.groupBoolean ?? 'Boolean'
  }
  const [open, setOpen] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])
  return (
    <div
      ref={ref}
      style={{
        width,
        flex: `0 0 ${width}px`,
        position: sticky ? 'sticky' : 'relative',
        left: sticky ? stickyLeft ?? 0 : undefined,
        zIndex: sticky ? 11 : 1,
        background: 'rgb(241 245 249)', // slate-100 — 불투명 (스크롤 시 뒤 데이터 비치는 문제 방지)
      }}
      className="flex items-center justify-end gap-1 border-r last:border-r-0 px-2 py-0 cursor-pointer hover:bg-muted/60 select-none text-muted-foreground"
      onClick={() => onChange && setOpen((o) => !o)}
      title={onChange ? labels?.selectTitle ?? 'Select aggregation' : undefined}
    >
      {type === 'none' ? (
        onChange ? <span className="text-[10px] opacity-60">{labels?.computePlaceholder ?? 'Calc'}</span> : null
      ) : (
        <>
          <span className="text-[10px] opacity-60">{aggLabel(type)}</span>
          <span className={cn('tabular-nums', align === 'left' && 'ml-auto')}>{value}</span>
        </>
      )}
      {open && onChange && (
        <div
          className="absolute right-0 top-full z-50 mt-1 w-44 max-h-72 overflow-auto rounded-md border bg-popover shadow-lg text-foreground"
          onClick={(e) => e.stopPropagation()}
        >
          {(['common', 'number', 'date', 'boolean'] as const).map((grp) => (
            <div key={grp}>
              <div className="px-2 pt-2 pb-1 text-[10px] font-semibold uppercase text-muted-foreground">
                {groupName(grp)}
              </div>
              {AGGREGATION_OPTIONS.filter((o) => o.group === grp).map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  className={cn(
                    'w-full text-left px-2 py-1.5 text-xs hover:bg-accent flex items-center justify-between',
                    type === opt.type && 'bg-accent font-semibold',
                  )}
                  onClick={() => {
                    onChange(opt.type)
                    setOpen(false)
                  }}
                >
                  <span>{aggLabel(opt.type)}</span>
                  {type === opt.type && <span className="text-primary">✓</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
