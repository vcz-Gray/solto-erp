'use client';

import { useState, useCallback } from 'react';
import { importWeeklyToTransfer } from '@/actions/transfer';
import type { WeeklyTransferPreview } from '@solto/shared';
import {
    Badge,
    Button,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

export default function WeeklyImportPage() {
    const [data, setData] = useState<WeeklyTransferPreview[]>([]);
    const [loading, setLoading] = useState(false);
    const [dateFrom, setDateFrom] = useState('');
    const [planType, setPlanType] = useState('ALL');

    const loadData = useCallback(async () => {
        if (!dateFrom) return;
        setLoading(true);
        const filters: { date_from: string; plan_type?: string } = { date_from: dateFrom };
        if (planType !== 'ALL') filters.plan_type = planType;
        const result = await importWeeklyToTransfer(filters);
        if (result.success && result.data) setData(result.data);
        setLoading(false);
    }, [dateFrom, planType]);

    const matchedCount = data.filter((d) => d.matched).length;
    const unmatchedCount = data.filter((d) => !d.matched).length;

    const columns: ColumnDef<WeeklyTransferPreview, unknown>[] = [
        { accessorKey: 'po_number', header: 'PO#' },
        {
            accessorKey: 'roll_number',
            header: '전사지코드',
            cell: ({ row }) => row.original.roll_number || <Badge variant="outline">미연결</Badge>,
        },
        { accessorKey: 'item_name', header: '아이템' },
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
            accessorKey: 'matched',
            header: '매칭',
            cell: ({ row }) =>
                row.original.matched ? (
                    <Badge>연결됨</Badge>
                ) : (
                    <Badge variant="destructive">미연결</Badge>
                ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">위클리→전사지 입력</h1>
                <div className="flex gap-2">
                    <Input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="w-36"
                    />
                    <Select value={planType} onValueChange={setPlanType}>
                        <SelectTrigger className="w-36">
                            <SelectValue placeholder="유형" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">전체</SelectItem>
                            <SelectItem value="CONNIE">Connie</SelectItem>
                            <SelectItem value="RESERVATION">Reservation</SelectItem>
                            <SelectItem value="BLANKET">Blanket</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button onClick={loadData} variant="outline" disabled={loading || !dateFrom}>
                        조회
                    </Button>
                </div>
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>총 {data.length}건</span>
                <span>매칭: {matchedCount}건</span>
                <span className="text-red-600">미연결: {unmatchedCount}건</span>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={data}
                    loading={loading}
                    emptyMessage="시점을 선택하고 조회하세요"
                    getRowClassName={(row) => (!row.matched ? 'bg-gray-50' : '')}
                />
            </div>
        </div>
    );
}
