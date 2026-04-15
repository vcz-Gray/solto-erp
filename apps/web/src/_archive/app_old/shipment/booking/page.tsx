'use client';

import { useState, useCallback } from 'react';
import { generateBookingDetail } from '@/actions/shipment';
import type { BookingDetailPreview } from '@solto/shared';
import { Badge, Button, Input, Tabs, TabsList, TabsTrigger, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

type BookingLine = BookingDetailPreview['lines'][number];

export default function BookingPage() {
    const [preview, setPreview] = useState<BookingDetailPreview | null>(null);
    const [loading, setLoading] = useState(false);
    const [tab, setTab] = useState<'PUNGKOOK' | 'FORWARDER'>('PUNGKOOK');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: Record<string, string> = {};
        if (dateFrom) filters.date_from = dateFrom;
        if (dateTo) filters.date_to = dateTo;
        const result = await generateBookingDetail(tab, filters);
        if (result.success && result.data) setPreview(result.data);
        else setPreview(null);
        setLoading(false);
    }, [tab, dateFrom, dateTo]);

    const columns: ColumnDef<BookingLine, unknown>[] = [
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
            accessorKey: 'weight_kg',
            header: '무게(kg)',
            cell: ({ row }) => row.original.weight_kg?.toFixed(1) || '-',
        },
        { accessorKey: 'etd', header: 'ETD', cell: ({ row }) => row.original.etd || '-' },
        {
            accessorKey: 'destination',
            header: '도착지',
            cell: ({ row }) => row.original.destination || <Badge variant="outline">미입력</Badge>,
        },
        {
            accessorKey: 'ship_method',
            header: '운송',
            cell: ({ row }) => row.original.ship_method || <Badge variant="outline">미입력</Badge>,
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">부킹 디테일</h1>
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
            <Tabs value={tab} onValueChange={(v) => setTab(v as 'PUNGKOOK' | 'FORWARDER')}>
                <TabsList>
                    <TabsTrigger value="PUNGKOOK">풍국</TabsTrigger>
                    <TabsTrigger value="FORWARDER">포워더</TabsTrigger>
                </TabsList>
            </Tabs>
            {preview && (
                <div className="flex gap-4 text-xs text-gray-500">
                    <span>총 수량: {preview.total_quantity.toLocaleString()}</span>
                    <span>총 롤수: {preview.total_rolls.toLocaleString()}</span>
                </div>
            )}
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={preview?.lines || []}
                    loading={loading}
                    emptyMessage="부킹 데이터가 없습니다"
                />
            </div>
        </div>
    );
}
