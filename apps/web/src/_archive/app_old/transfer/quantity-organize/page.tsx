'use client';

import { useState, useCallback } from 'react';
import { getTransferQuantityByType } from '@/actions/transfer';
import type { TransferQuantityItem } from '@solto/shared';
import { Badge, Button, Tabs, TabsList, TabsTrigger, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const PLAN_TYPES = [
    { value: 'CONNIE', label: 'Connie' },
    { value: 'RESERVATION', label: 'Reservation' },
    { value: 'RMPO', label: 'rmpo' },
    { value: 'OTHER_PLAN', label: '다른plan' },
    { value: 'BLANKET', label: 'Blanket' },
];

export default function TransferQuantityPage() {
    const [data, setData] = useState<TransferQuantityItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [planType, setPlanType] = useState('CONNIE');

    const loadData = useCallback(async () => {
        setLoading(true);
        const result = await getTransferQuantityByType(planType);
        if (result.success && result.data) setData(result.data);
        setLoading(false);
    }, [planType]);

    const columns: ColumnDef<TransferQuantityItem, unknown>[] = [
        { accessorKey: 'roll_number', header: '전사지코드' },
        { accessorKey: 'product_name', header: '아이템' },
        {
            accessorKey: 'color_name',
            header: '칼라',
            cell: ({ row }) => row.original.color_name || '-',
        },
        {
            accessorKey: 'needed_qty',
            header: '필요수량',
            cell: ({ row }) => row.original.needed_qty.toLocaleString(),
        },
        {
            accessorKey: 'current_stock',
            header: '현재재고',
            cell: ({ row }) => row.original.current_stock.toLocaleString(),
        },
        {
            accessorKey: 'shortage',
            header: '부족수량',
            cell: ({ row }) =>
                row.original.shortage > 0 ? (
                    <span className="text-red-600 font-medium">
                        {row.original.shortage.toLocaleString()}
                    </span>
                ) : (
                    '0'
                ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">전사지 수량 정리</h1>
                <Button onClick={loadData} variant="outline" disabled={loading}>
                    조회
                </Button>
            </div>
            <Tabs value={planType} onValueChange={setPlanType}>
                <TabsList>
                    {PLAN_TYPES.map((t) => (
                        <TabsTrigger key={t.value} value={t.value}>
                            {t.label}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>총 {data.length}건</span>
                <span className="text-red-600">
                    부족: {data.filter((d) => d.shortage > 0).length}건
                </span>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={data}
                    loading={loading}
                    emptyMessage="전사지 데이터가 없습니다. 조회 버튼을 눌러주세요."
                    getRowClassName={(row) => (row.shortage > 0 ? 'bg-red-50' : '')}
                />
            </div>
        </div>
    );
}
