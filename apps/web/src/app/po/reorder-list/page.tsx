'use client';

import { useState, useEffect, useCallback } from 'react';
import { generateReorderList } from '@/actions/po';
import type { ReorderItem } from '@solto/shared';
import {
    Badge,
    Button,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import { exportToExcelWithTemplate, downloadExcelBlob } from '@solto/shared/utils';
import type { ColumnDef } from '@tanstack/react-table';

export default function ReorderListPage() {
    const [data, setData] = useState<ReorderItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [brand, setBrand] = useState('ALL');

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: { brand?: string } = {};
        if (brand !== 'ALL') filters.brand = brand;
        const result = await generateReorderList(filters);
        if (result.success && result.data) setData(result.data);
        setLoading(false);
    }, [brand]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    function handleExport() {
        const blob = exportToExcelWithTemplate(
            data as unknown as Record<string, unknown>[],
            'REORDER_LIST',
            '발주필요리스트.xlsx',
        );
        downloadExcelBlob(blob, '발주필요리스트.xlsx');
    }

    const columns: ColumnDef<ReorderItem, unknown>[] = [
        { accessorKey: 'product_name', header: '아이템명' },
        {
            accessorKey: 'color_name',
            header: '칼라',
            cell: ({ row }) => row.original.color_name || '-',
        },
        {
            accessorKey: 'order_quantity',
            header: '오더수량',
            cell: ({ row }) => row.original.order_quantity.toLocaleString(),
        },
        {
            accessorKey: 'current_stock',
            header: '현재재고',
            cell: ({ row }) => row.original.current_stock.toLocaleString(),
        },
        {
            accessorKey: 'shortage',
            header: '부족수량',
            cell: ({ row }) => row.original.shortage.toLocaleString(),
        },
        {
            accessorKey: 'moq',
            header: 'MOQ',
            cell: ({ row }) => row.original.moq?.toLocaleString() || '-',
        },
        {
            accessorKey: 'lead_time_days',
            header: '리드타임(일)',
            cell: ({ row }) => row.original.lead_time_days || '-',
        },
        {
            accessorKey: 'recommended_order_qty',
            header: '추천발주량',
            cell: ({ row }) => row.original.recommended_order_qty.toLocaleString(),
        },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => {
                const s = row.original.status;
                if (s === 'NEEDED') return <Badge variant="secondary">발주필요</Badge>;
                if (s === 'UNVERIFIED') return <Badge variant="outline">재고미확인</Badge>;
                return <Badge variant="default">충분</Badge>;
            },
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">발주 필요 리스트</h1>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={handleExport}
                    disabled={data.length === 0}
                >
                    엑셀 내보내기
                </Button>
            </div>
            <div className="flex gap-2">
                <Select value={brand} onValueChange={setBrand}>
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="브랜드" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="MK">MK</SelectItem>
                        <SelectItem value="COACH">Coach</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="text-xs text-gray-500">
                총 {data.length}건 · 발주필요 {data.filter((d) => d.status === 'NEEDED').length}건
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={data}
                    loading={loading}
                    emptyMessage="발주 필요 항목이 없습니다"
                    getRowClassName={(row) => {
                        if (row.status === 'NEEDED') return 'bg-yellow-50';
                        if (row.status === 'UNVERIFIED') return 'text-gray-400 italic';
                        return '';
                    }}
                />
            </div>
        </div>
    );
}
