'use client';

import { useState, useCallback } from 'react';
import { generateTransactionStatement } from '@/actions/shipment';
import type { TransactionStatementPreview } from '@solto/shared';
import {
    Badge,
    Button,
    Input,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

type StatementLine = TransactionStatementPreview['lines'][number];

export default function TransactionStatementPage() {
    const [preview, setPreview] = useState<TransactionStatementPreview | null>(null);
    const [loading, setLoading] = useState(false);
    const [tab, setTab] = useState<'SIMONE' | 'PUNGKOOK'>('SIMONE');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: Record<string, string> = {};
        if (dateFrom) filters.date_from = dateFrom;
        if (dateTo) filters.date_to = dateTo;
        const result = await generateTransactionStatement(tab, filters);
        if (result.success && result.data) setPreview(result.data);
        else setPreview(null);
        setLoading(false);
    }, [tab, dateFrom, dateTo]);

    const columns: ColumnDef<StatementLine, unknown>[] = [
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
            accessorKey: 'roll_count',
            header: '롤수',
            cell: ({ row }) => row.original.roll_count?.toLocaleString() || '-',
        },
        {
            accessorKey: 'unit_price',
            header: '단가',
            cell: ({ row }) => `$${row.original.unit_price.toFixed(2)}`,
        },
        {
            accessorKey: 'amount',
            header: '금액',
            cell: ({ row }) => `$${row.original.amount.toFixed(2)}`,
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">거래명세표</h1>
                <div className="flex gap-2">
                    <Input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="w-36"
                    />
                    <Input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className="w-36"
                    />
                    <Button onClick={loadData} variant="outline" disabled={loading}>
                        조회
                    </Button>
                </div>
            </div>
            <Tabs value={tab} onValueChange={(v) => setTab(v as 'SIMONE' | 'PUNGKOOK')}>
                <TabsList>
                    <TabsTrigger value="SIMONE">시몬느</TabsTrigger>
                    <TabsTrigger value="PUNGKOOK">풍국</TabsTrigger>
                </TabsList>
            </Tabs>
            {preview && (
                <div className="flex gap-4 text-xs text-gray-500">
                    <span>명세표#: {preview.statement_number}</span>
                    <span>총 수량: {preview.total_quantity.toLocaleString()}</span>
                    <span>총 롤수: {preview.total_rolls.toLocaleString()}</span>
                    <span>총 금액: ${preview.total_amount.toFixed(2)}</span>
                </div>
            )}
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={preview?.lines || []}
                    loading={loading}
                    emptyMessage="거래명세표 데이터가 없습니다"
                />
            </div>
        </div>
    );
}
