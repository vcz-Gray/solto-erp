'use client';

import { useRef, useMemo, useCallback } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    getFilteredRowModel,
    flexRender,
    type ColumnDef,
    type SortingState,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useState } from 'react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface VirtualDataTableProps<T> {
    data: T[];
    columns: ColumnDef<T, unknown>[];
    rowHeight?: number;
    stickyColumns?: number; // 좌측 고정 열 수
    globalFilter?: string;
    onRowClick?: (row: T) => void;
    getRowClassName?: (row: T) => string;
    loading?: boolean;
    emptyMessage?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function VirtualDataTable<T>({
    data,
    columns,
    rowHeight = 32,
    stickyColumns = 0,
    globalFilter = '',
    onRowClick,
    getRowClassName,
    loading = false,
    emptyMessage = '데이터가 없습니다.',
}: VirtualDataTableProps<T>) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const [sorting, setSorting] = useState<SortingState>([]);

    const table = useReactTable({
        data,
        columns,
        state: { sorting, globalFilter },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
    });

    const { rows } = table.getRowModel();
    const headerGroups = table.getHeaderGroups();
    const visibleColumns = table.getVisibleLeafColumns();

    // Total content width = sum of all column sizes
    const totalWidth = useMemo(
        () => visibleColumns.reduce((sum, col) => sum + col.getSize(), 0),
        [visibleColumns],
    );

    // Cumulative left offsets for sticky columns
    const stickyLeftOffsets = useMemo(() => {
        const offsets: number[] = [];
        let acc = 0;
        for (let i = 0; i < stickyColumns; i++) {
            offsets.push(acc);
            acc += visibleColumns[i]?.getSize() ?? 0;
        }
        return offsets;
    }, [stickyColumns, visibleColumns]);

    const virtualizer = useVirtualizer({
        count: rows.length,
        getScrollElement: () => scrollRef.current,
        estimateSize: () => rowHeight,
        overscan: 20,
    });

    const stickyStyle = useCallback(
        (colIdx: number, bg: string): React.CSSProperties | undefined => {
            if (colIdx >= stickyColumns) return undefined;
            return {
                position: 'sticky',
                left: stickyLeftOffsets[colIdx],
                zIndex: 1,
                backgroundColor: bg,
            };
        },
        [stickyColumns, stickyLeftOffsets],
    );

    return (
        <div className="flex flex-col h-full border rounded bg-white">
            {/* Scrollable area: both horizontal and vertical */}
            <div ref={scrollRef} className="flex-1 min-h-0 overflow-auto relative">
                {/* Inner content sized to full table width × virtual height */}
                <div style={{ width: totalWidth, minWidth: '100%' }}>
                    {/* Sticky header */}
                    <div
                        className="sticky top-0 z-20 bg-gray-50 border-b"
                        style={{ width: totalWidth, minWidth: '100%' }}
                    >
                        {headerGroups.map((hg) => (
                            <div key={hg.id} className="flex">
                                {hg.headers.map((header, colIdx) => (
                                    <div
                                        key={header.id}
                                        className={`flex items-center px-2 py-1.5 text-xs font-medium text-gray-600 select-none border-r border-gray-100 last:border-r-0 ${
                                            header.column.getCanSort()
                                                ? 'cursor-pointer hover:text-blue-600 hover:bg-gray-100'
                                                : ''
                                        }`}
                                        style={{
                                            width: header.getSize(),
                                            minWidth: header.getSize(),
                                            ...stickyStyle(colIdx, '#f9fafb'),
                                            ...(colIdx < stickyColumns ? { zIndex: 30 } : {}),
                                        }}
                                        onClick={header.column.getToggleSortingHandler()}
                                    >
                                        <span className="truncate">
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                      header.column.columnDef.header,
                                                      header.getContext(),
                                                  )}
                                        </span>
                                        {header.column.getIsSorted() === 'asc' && (
                                            <span className="ml-1 text-blue-500">▲</span>
                                        )}
                                        {header.column.getIsSorted() === 'desc' && (
                                            <span className="ml-1 text-blue-500">▼</span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>

                    {/* Virtual rows container */}
                    <div
                        style={{
                            height: virtualizer.getTotalSize(),
                            position: 'relative',
                        }}
                    >
                        {virtualizer.getVirtualItems().map((virtualRow) => {
                            const row = rows[virtualRow.index]!;
                            const rowClass = getRowClassName?.(row.original) ?? '';
                            const isEven = virtualRow.index % 2 === 0;

                            return (
                                <div
                                    key={row.id}
                                    className={`flex border-b border-gray-50 ${
                                        isEven ? 'bg-white' : 'bg-gray-50/30'
                                    } hover:bg-blue-50/40 ${rowClass} ${onRowClick ? 'cursor-pointer' : ''}`}
                                    style={{
                                        position: 'absolute',
                                        top: 0,
                                        transform: `translateY(${virtualRow.start}px)`,
                                        height: rowHeight,
                                        width: totalWidth,
                                        minWidth: '100%',
                                    }}
                                    onClick={() => onRowClick?.(row.original)}
                                >
                                    {row.getVisibleCells().map((cell, colIdx) => (
                                        <div
                                            key={cell.id}
                                            className="flex items-center px-2 text-xs truncate"
                                            style={{
                                                width: cell.column.getSize(),
                                                minWidth: cell.column.getSize(),
                                                ...stickyStyle(
                                                    colIdx,
                                                    isEven ? '#ffffff' : '#fafafa',
                                                ),
                                            }}
                                        >
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext(),
                                            )}
                                        </div>
                                    ))}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Footer: row count - sticky at bottom */}
            {loading ? (
                <div className="py-8 text-center text-xs text-gray-400 border-t">로딩 중...</div>
            ) : rows.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-400 border-t">
                    {emptyMessage}
                </div>
            ) : (
                <div className="shrink-0 border-t bg-gray-50 px-3 py-1.5 text-xs text-gray-500">
                    총 {rows.length.toLocaleString()}행
                </div>
            )}
        </div>
    );
}
