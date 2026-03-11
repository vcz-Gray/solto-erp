'use client';

import { useState, useEffect } from 'react';
import { getOverdueRecords } from '@/actions/accounts-payable';
import type { APRecord } from '@solto/shared';
import { Card, CardContent, CardHeader, CardTitle, Badge, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2 });
const today = new Date();
const getDaysOverdue = (dueDate: string | null) => {
    if (!dueDate) return 0;
    return Math.max(
        0,
        Math.floor((today.getTime() - new Date(dueDate).getTime()) / (1000 * 60 * 60 * 24)),
    );
};

const columns: ColumnDef<APRecord, unknown>[] = [
    {
        id: 'supplier',
        header: '업체명',
        cell: ({ row }) => {
            const s = (row.original as { suppliers?: { name?: string } | null }).suppliers;
            return <span className="font-medium">{s?.name || '-'}</span>;
        },
    },
    { accessorKey: 'brand', header: '브랜드' },
    {
        accessorKey: 'transaction_type',
        header: '유형',
        cell: ({ row }) => (row.original.transaction_type === 'RECEIVABLE' ? '미수금' : '미지급금'),
    },
    {
        accessorKey: 'amount',
        header: '금액',
        cell: ({ row }) => <span className="text-right block">{fmt(row.original.amount)}</span>,
    },
    {
        id: 'balance',
        header: '잔액',
        cell: ({ row }) => (
            <span className="text-right block font-medium text-red-600">
                {fmt(row.original.amount - row.original.paid_amount)}
            </span>
        ),
    },
    { accessorKey: 'due_date', header: '만기일', cell: ({ row }) => row.original.due_date || '-' },
    {
        id: 'days',
        header: '연체일수',
        cell: ({ row }) => {
            const d = getDaysOverdue(row.original.due_date);
            return (
                <span className={`font-medium ${d >= 30 ? 'text-red-700' : 'text-red-500'}`}>
                    {d}일
                </span>
            );
        },
    },
    {
        accessorKey: 'status',
        header: '상태',
        cell: () => (
            <Badge variant="destructive" className="text-[10px]">
                연체
            </Badge>
        ),
    },
];

export default function APOverduePage() {
    const [records, setRecords] = useState<APRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        setLoading(true);
        const data = await getOverdueRecords();
        setRecords(data as APRecord[]);
        setLoading(false);
    }

    const receivableOverdue = records.filter((r) => r.transaction_type === 'RECEIVABLE');
    const payableOverdue = records.filter((r) => r.transaction_type === 'PAYABLE');
    const totalReceivable = receivableOverdue.reduce((s, r) => s + (r.amount - r.paid_amount), 0);
    const totalPayable = payableOverdue.reduce((s, r) => s + (r.amount - r.paid_amount), 0);

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">연체 목록</h1>
            <div className="grid gap-3 sm:grid-cols-3">
                <Card>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">총 연체 건수</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold text-red-600">{records.length}건</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">미수금 연체</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold">{fmt(totalReceivable)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">미지급금 연체</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold">{fmt(totalPayable)}</p>
                    </CardContent>
                </Card>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={records}
                    loading={loading}
                    emptyMessage="연체 건이 없습니다"
                />
            </div>
        </div>
    );
}
