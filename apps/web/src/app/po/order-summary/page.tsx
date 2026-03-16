'use client';

import { useState, useCallback } from 'react';
import { exportOrderSummary } from '@/actions/po';
import type { OrderSummaryData } from '@solto/shared';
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
import type { ColumnDef } from '@tanstack/react-table';

export default function OrderSummaryPage() {
    const [data, setData] = useState<OrderSummaryData[]>([]);
    const [loading, setLoading] = useState(false);
    const [planStage, setPlanStage] = useState('ALL');

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: Record<string, string> = { brand: 'COACH' };
        if (planStage !== 'ALL') filters.plan_stage = planStage;
        const result = await exportOrderSummary(filters);
        if (result.success && result.data) setData(result.data);
        setLoading(false);
    }, [planStage]);

    const columns: ColumnDef<OrderSummaryData, unknown>[] = [
        { accessorKey: 'po_number', header: 'PO#' },
        { accessorKey: 'item_name', header: '아이템명' },
        {
            accessorKey: 'color_name',
            header: '칼라',
            cell: ({ row }) => row.original.color_name || '-',
        },
        {
            accessorKey: 'quantity',
            header: '수량',
            cell: ({ row }) => row.original.quantity.toLocaleString(),
        },
        {
            accessorKey: 'unit_price',
            header: '단가',
            cell: ({ row }) =>
                row.original.unit_price != null ? (
                    `$${row.original.unit_price.toFixed(2)}`
                ) : (
                    <Badge variant="outline">미입력</Badge>
                ),
        },
        {
            accessorKey: 'amount',
            header: '금액',
            cell: ({ row }) =>
                row.original.amount != null ? `$${row.original.amount.toFixed(2)}` : '-',
        },
        {
            accessorKey: 'delivery_date',
            header: '납기',
            cell: ({ row }) => row.original.delivery_date || '-',
        },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => <Badge variant="secondary">{row.original.status}</Badge>,
        },
        {
            accessorKey: 'plan_stage',
            header: '플랜',
            cell: ({ row }) => row.original.plan_stage || '-',
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">오더정리파일 (Coach)</h1>
                <div className="flex gap-2">
                    <Select value={planStage} onValueChange={setPlanStage}>
                        <SelectTrigger className="w-36">
                            <SelectValue placeholder="플랜" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">전체</SelectItem>
                            <SelectItem value="CONNIE">Connie</SelectItem>
                            <SelectItem value="RESERVATION">Reservation</SelectItem>
                            <SelectItem value="BLANKET">Blanket</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button onClick={loadData} variant="outline" disabled={loading}>
                        조회
                    </Button>
                </div>
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>총 {data.length}건</span>
                <span>누락: {data.filter((d) => d.unit_price == null).length}건</span>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={data}
                    loading={loading}
                    emptyMessage="오더 데이터가 없습니다"
                    getRowClassName={(row) => (row.unit_price == null ? 'bg-yellow-50' : '')}
                />
            </div>
        </div>
    );
}
