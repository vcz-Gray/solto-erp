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
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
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
  ArrowUpDown,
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

  /** 컴팩트 디자인 */
  dense?: boolean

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
  excelFilename = 'export',
  dense,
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
  const [sorting, setSorting] = React.useState<SortingState>([])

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
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnSizingChange: setColumnSizing,
    onColumnOrderChange: setColumnOrder,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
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
  const stickyLeftOffsets = React.useMemo<Record<string, number>>(() => {
    const map: Record<string, number> = {}
    let acc = 0
    for (const col of visibleColumns) {
      const meta = col.columnDef.meta as ErpColumnMeta<T> | undefined
      if (meta?.sticky === 'left') {
        map[col.id] = acc
        acc += col.getSize()
      }
    }
    return map
  }, [visibleColumns, columnSizing])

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

  // ── Excel 내보내기 ────────────────────────────────────────
  const handleExcelExport = React.useCallback(async () => {
    const XLSX = await import('xlsx')
    const cols = table.getVisibleLeafColumns().filter((c) => c.id !== '__select')
    const headers = cols.map((c) => {
      const meta = c.columnDef.meta as ErpColumnMeta<T> | undefined
      return meta?.label ?? String(c.columnDef.header ?? c.id)
    })
    const dataRows = table.getRowModel().rows.map((row) =>
      cols.map((col) => {
        const raw = (row.original as Record<string, unknown>)[col.id]
        return raw == null ? '' : raw
      }),
    )
    const ws = XLSX.utils.aoa_to_sheet([headers, ...dataRows])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
    XLSX.writeFile(wb, `${excelFilename}_${new Date().toISOString().slice(0, 10)}.xlsx`)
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
            dense={dense}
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
}: BodyProps<T>) {
  const parentRef = React.useRef<HTMLDivElement>(null)
  const rows = table.getRowModel().rows
  const totalWidth = table.getTotalSize()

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
                    canReorder={!!canReorder}
                    canResize={!!canResize}
                    stickyLeft={stickyLeftOffsets[header.column.id]}
                    dropTarget={columnDropTarget}
                  />
                )
              })}
            </div>
          </SortableContext>
        ))}
      </div>
    )
  }

  const renderRow = (row: Row<T>, rowIndex: number, virtualStyle?: React.CSSProperties) => {
    const tr = (
      <div
        key={row.id}
        role="row"
        style={virtualStyle}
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
      <div className="overflow-x-auto">
        <div style={{ width: totalWidth, minWidth: '100%' }}>
          {renderHeader()}
          <div className="text-center py-12 text-muted-foreground text-sm">
            <EmptyContent emptyState={emptyState} fallback={labels?.empty ?? 'No results'} />
          </div>
        </div>
      </div>
    )
  }

  if (virtual) {
    return (
      <div ref={parentRef} className="max-h-[70vh] overflow-auto">
        <div style={{ width: totalWidth, minWidth: '100%' }}>
          {renderHeader()}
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
    )
  }

  return (
    <div className="overflow-x-auto">
      <div style={{ width: totalWidth, minWidth: '100%' }}>
        {renderHeader()}
        <div role="rowgroup">
          {rows.map((row, rowIndex) => renderRow(row, rowIndex))}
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
  canReorder,
  canResize,
  stickyLeft,
  dropTarget,
}: {
  header: Header<T, unknown>
  canReorder: boolean
  canResize: boolean
  stickyLeft?: number
  dropTarget: ColumnDropTarget | null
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
              canReorder ? 'cursor-grab active:cursor-grabbing' : canSort && 'cursor-pointer',
              canSort && 'hover:text-foreground',
            )}
            onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
          >
            <span className="truncate">{flexRender(header.column.columnDef.header, header.getContext())}</span>
            {canSort &&
              (sorted === 'asc' ? (
                <ArrowUp className="h-3 w-3 shrink-0" />
              ) : sorted === 'desc' ? (
                <ArrowDown className="h-3 w-3 shrink-0" />
              ) : (
                <ArrowUpDown className="h-3 w-3 opacity-30 shrink-0" />
              ))}
          </span>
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
  const stickyBg = sticky
    ? row.getIsSelected()
      ? 'hsl(var(--primary) / 0.05)'
      : 'hsl(var(--card))'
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
    const parsed = meta.editValueParser
      ? meta.editValueParser(value)
      : meta.editType === 'number'
        ? value === '' ? null : Number(value)
        : value
    void onSave(parsed)
  }, [value, meta, onSave])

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
      className="w-full bg-background border border-primary rounded px-1.5 py-0.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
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
