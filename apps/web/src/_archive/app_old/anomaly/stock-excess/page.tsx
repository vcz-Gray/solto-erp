'use client';

import { useState, useEffect, useCallback } from 'react';
import { getStockExcessReport } from '@/actions/anomaly';
import type { StockExcessItem, StockExcessFilters } from '@solto/shared';
import {
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const STATUS_CONFIG: Record<
    string,
    { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
    EXCESS: { label: '초과', variant: 'destructive' },
    SHORTAGE: { label: '부족', variant: 'secondary' },
    BALANCED: { label: '적정', variant: 'default' },
    NO_INVENTORY: { label: '재고미등록', variant: 'outline' },
};

export default function StockExcessPage() {
    const [data, setData] = useState<StockExcessItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [seasonId, setSeasonId] = useState('ALL');
    const [brand, setBrand] = useState('ALL');
    const [factoryId, setFactoryId] = useState('ALL');

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: StockExcessFilters = {};
        if (seasonId !== 'ALL') filters.season_id = seasonId;
        if (brand !== 'ALL') filters.brand = brand;
        if (factoryId !== 'ALL') filters.factory_id = factoryId;
        const result = await getStockExcessReport(filters);
        if (result.success && result.data) setData(result.data);
        setLoading(false);
    }, [seasonId, brand, factoryId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const excessCount = data.filter((d) => d.status === 'EXCESS').length;
    const shortageCount = data.filter((d) => d.status === 'SHORTAGE').length;
    const noInvCount = data.filter((d) => d.status === 'NO_INVENTORY').length;

    const columns: ColumnDef<StockExcessItem, unknown>[] = [
        {
            accessorKey: 'po_number',
            header: 'PO#',
            cell: ({ row }) => row.original.po_number || '-',
        },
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
            accessorKey: 'excess_quantity',
            header: '초과수량',
            cell: ({ row }) => row.original.excess_quantity.toLocaleString(),
        },
        {
            accessorKey: 'excess_ratio',
            header: '초과비율(%)',
            cell: ({ row }) =>
                row.original.status === 'NO_INVENTORY' ? '-' : `${row.original.excess_ratio}%`,
        },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => {
                const cfg = STATUS_CONFIG[row.original.status];
                return cfg ? <Badge variant={cfg.variant}>{cfg.label}</Badge> : row.original.status;
            },
        },
        {
            accessorKey: 'factory_name',
            header: '공장',
            cell: ({ row }) => row.original.factory_name || '-',
        },
        {
            accessorKey: 'season_code',
            header: '시즌',
            cell: ({ row }) => row.original.season_code || '-',
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">재고 초과 분석</h1>
            <div className="flex gap-2 flex-wrap">
                <Select value={brand} onValueChange={setBrand}>
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="브랜드" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체 브랜드</SelectItem>
                        <SelectItem value="MK">MK</SelectItem>
                        <SelectItem value="COACH">Coach</SelectItem>
                        <SelectItem value="KS">KS</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>총 {data.length}건</span>
                {excessCount > 0 && <span className="text-red-600">초과: {excessCount}건</span>}
                {shortageCount > 0 && (
                    <span className="text-yellow-600">부족: {shortageCount}건</span>
                )}
                {noInvCount > 0 && (
                    <span className="text-gray-400">재고미등록: {noInvCount}건</span>
                )}
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={data}
                    loading={loading}
                    emptyMessage="재고 초과 데이터가 없습니다"
                    getRowClassName={(row) => {
                        if (row.status === 'EXCESS') return 'bg-red-50';
                        if (row.status === 'SHORTAGE') return 'bg-yellow-50';
                        if (row.status === 'NO_INVENTORY') return 'text-gray-400';
                        return '';
                    }}
                />
            </div>
        </div>
    );
}
