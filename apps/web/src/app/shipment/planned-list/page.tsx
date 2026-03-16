'use client';

import { useState, useCallback } from 'react';
import { generateShipmentListByTarget } from '@/actions/shipment';
import type { ShipmentListItem } from '@solto/shared';
import { Badge, Button, Tabs, TabsList, TabsTrigger, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const DEADLINE_CONFIG: Record<
    string,
    { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
    OVERDUE: { label: '납기초과', variant: 'destructive' },
    SOON: { label: '임박', variant: 'secondary' },
    ON_TIME: { label: '정상', variant: 'default' },
    UNSET: { label: '미설정', variant: 'outline' },
};

export default function PlannedListPage() {
    const [data, setData] = useState<ShipmentListItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [tab, setTab] = useState<'SIMONE' | 'PUNGKOOK'>('SIMONE');

    const loadData = useCallback(async () => {
        setLoading(true);
        const result = await generateShipmentListByTarget(tab);
        if (result.success && result.data) setData(result.data);
        else setData([]);
        setLoading(false);
    }, [tab]);

    const columns: ColumnDef<ShipmentListItem, unknown>[] = [
        { accessorKey: 'po_number', header: 'PO#' },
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
            accessorKey: 'open_quantity',
            header: '미출고',
            cell: ({ row }) => row.original.open_quantity.toLocaleString(),
        },
        { accessorKey: 'etd', header: 'ETD', cell: ({ row }) => row.original.etd || '-' },
        {
            accessorKey: 'factory_name',
            header: '공장',
            cell: ({ row }) => row.original.factory_name || '-',
        },
        {
            accessorKey: 'deadline_status',
            header: '납기상태',
            cell: ({ row }) => {
                const cfg = DEADLINE_CONFIG[row.original.deadline_status];
                return cfg ? <Badge variant={cfg.variant}>{cfg.label}</Badge> : '-';
            },
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">출고예정 리스트</h1>
                <Button onClick={loadData} variant="outline" disabled={loading}>
                    조회
                </Button>
            </div>
            <Tabs
                value={tab}
                onValueChange={(v) => {
                    setTab(v as 'SIMONE' | 'PUNGKOOK');
                }}
            >
                <TabsList>
                    <TabsTrigger value="SIMONE">시몬느</TabsTrigger>
                    <TabsTrigger value="PUNGKOOK">풍국</TabsTrigger>
                </TabsList>
            </Tabs>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>총 {data.length}건</span>
                <span className="text-red-600">
                    납기초과: {data.filter((d) => d.deadline_status === 'OVERDUE').length}건
                </span>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={data}
                    loading={loading}
                    emptyMessage="출고예정 데이터가 없습니다"
                    getRowClassName={(row) => {
                        if (row.deadline_status === 'OVERDUE') return 'bg-red-50';
                        if (row.deadline_status === 'UNSET') return 'text-gray-400';
                        return '';
                    }}
                />
            </div>
        </div>
    );
}
