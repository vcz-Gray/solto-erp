'use client';

import { useRef, useMemo } from 'react';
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
}: VirtualDataTableProps<T>) {
    const parentRef = useRef<HTMLDivElement>(null);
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

    const virtualizer = useVirtualizer({
        count: rows.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => rowHeight,
        overscan: 20,
    });

    const headerGroups = table.getHeaderGroups();

    return (
        <div ref={parentRef} className="overflow-auto border rounded" style={{ maxHeight: '80vh' }}>
            <div style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
                {/* Header */}
                <table className="w-full text-xs" style={{ tableLayout: 'fixed' }}>
                    <thead className="sticky top-0 z-10 bg-gray-50">
                        {headerGroups.map((hg) => (
                            <tr key={hg.id} className="border-b">
                                {hg.headers.map((header, colIdx) => (
                                    <th
                                        key={header.id}
                                        className={`px-2 py-1.5 text-left text-gray-600 select-none ${
                                            header.column.getCanSort()
                                                ? 'cursor-pointer hover:text-blue-600'
                                                : ''
                                        }`}
                                        style={{
                                            width: header.getSize(),
                                            position: colIdx < stickyColumns ? 'sticky' : undefined,
                                            left:
                                                colIdx < stickyColumns
                                                    ? `${colIdx * 120}px`
                                                    : undefined,
                                            zIndex: colIdx < stickyColumns ? 20 : undefined,
                                            backgroundColor:
                                                colIdx < stickyColumns ? '#f9fafb' : undefined,
                                        }}
                                        onClick={header.column.getToggleSortingHandler()}
                                    >
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(
                                                  header.column.columnDef.header,
                                                  header.getContext(),
                                              )}
                                        {header.column.getIsSorted() === 'asc' && ' ▲'}
                                        {header.column.getIsSorted() === 'desc' && ' ▼'}
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>
                </table>

                {/* Virtual Rows */}
                {virtualizer.getVirtualItems().map((virtualRow) => {
                    const row = rows[virtualRow.index]!;
                    const rowClass = getRowClassName?.(row.original) ?? '';

                    return (
                        <div
                            key={row.id}
                            className={`flex border-b hover:bg-blue-50/30 ${rowClass}`}
                            style={{
                                position: 'absolute',
                                top: 0,
                                transform: `translateY(${virtualRow.start}px)`,
                                height: `${rowHeight}px`,
                                width: '100%',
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
                                        position: colIdx < stickyColumns ? 'sticky' : undefined,
                                        left:
                                            colIdx < stickyColumns
                                                ? `${colIdx * 120}px`
                                                : undefined,
                                        zIndex: colIdx < stickyColumns ? 10 : undefined,
                                        backgroundColor:
                                            colIdx < stickyColumns ? 'inherit' : undefined,
                                    }}
                                >
                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </div>
                            ))}
                        </div>
                    );
                })}
            </div>

            {/* Empty state */}
            {rows.length === 0 && (
                <div className="py-8 text-center text-xs text-gray-500">데이터가 없습니다.</div>
            )}

            {/* Row count */}
            <div className="sticky bottom-0 border-t bg-gray-50 px-2 py-1 text-xs text-gray-500">
                총 {rows.length.toLocaleString()}행
            </div>
        </div>
    );
}
