'use client';

import { useState, useEffect, useCallback } from 'react';
import { getTransferPapers, exportPSDResults } from '@/actions/transfer';
import type { TransferPaper, PSDExportData } from '@solto/shared';
import { Badge, Button, Checkbox, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

export default function PSDExportPage() {
    const [papers, setPapers] = useState<TransferPaper[]>([]);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(async () => {
        setLoading(true);
        const data = await getTransferPapers();
        setPapers(data);
        setLoading(false);
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const toggleSelect = (id: string) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleExport = async () => {
        if (selected.size === 0) return;
        await exportPSDResults([...selected]);
    };

    const columns: ColumnDef<TransferPaper, unknown>[] = [
        {
            id: 'select',
            header: '',
            cell: ({ row }) => (
                <Checkbox
                    checked={selected.has(row.original.id)}
                    onCheckedChange={() => toggleSelect(row.original.id)}
                />
            ),
        },
        { accessorKey: 'roll_number', header: '전사지코드' },
        { accessorKey: 'item_name', header: '아이템' },
        {
            accessorKey: 'color_name',
            header: '칼라',
            cell: ({ row }) => row.original.color_name || '-',
        },
        {
            accessorKey: 'plate_count',
            header: '도수',
            cell: ({ row }) => row.original.plate_count || '-',
        },
        {
            accessorKey: 'separation_count',
            header: '분판수',
            cell: ({ row }) => row.original.separation_count || '-',
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">PSD 추출 엑셀</h1>
                <Button onClick={handleExport} disabled={selected.size === 0}>
                    엑셀 내보내기 ({selected.size}건)
                </Button>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={papers}
                    loading={loading}
                    emptyMessage="전사지 데이터가 없습니다"
                />
            </div>
        </div>
    );
}
