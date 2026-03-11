'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { getAPRecords } from '@/actions/accounts-payable';
import type { APRecord, APFilters, APStatus } from '@solto/shared';
import {
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Input,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const STATUS_VARIANT: Record<APStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    OPEN: 'default',
    PARTIAL: 'secondary',
    PAID: 'outline',
    OVERDUE: 'destructive',
};
const STATUS_LABEL: Record<APStatus, string> = {
    OPEN: '미결',
    PARTIAL: '부분결제',
    PAID: '완결',
    OVERDUE: '연체',
};
const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2 });

const columns: ColumnDef<APRecord, unknown>[] = [
    {
        accessorKey: 'transaction_type',
        header: '유형',
        cell: ({ row }) => (row.original.transaction_type === 'RECEIVABLE' ? '미수금' : '미지급금'),
    },
    { accessorKey: 'brand', header: '브랜드' },
    {
        accessorKey: 'amount',
        header: '금액',
        cell: ({ row }) => (
            <span className="text-right block font-medium">{fmt(row.original.amount)}</span>
        ),
    },
    { accessorKey: 'currency', header: '통화' },
    {
        id: 'amount_krw',
        header: '원화',
        cell: ({ row }) => (
            <span className="text-right block">
                ₩{(row.original.amount_krw || 0).toLocaleString('ko-KR')}
            </span>
        ),
    },
    {
        accessorKey: 'paid_amount',
        header: '결제액',
        cell: ({ row }) => (
            <span className="text-right block">{fmt(row.original.paid_amount)}</span>
        ),
    },
    {
        id: 'balance',
        header: '잔액',
        cell: ({ row }) => (
            <span className="text-right block font-medium">
                {fmt(row.original.amount - row.original.paid_amount)}
            </span>
        ),
    },
    { accessorKey: 'due_date', header: '만기일', cell: ({ row }) => row.original.due_date || '-' },
    {
        accessorKey: 'status',
        header: '상태',
        cell: ({ row }) => (
            <Badge
                variant={STATUS_VARIANT[row.original.status as APStatus]}
                className="text-[10px]"
            >
                {STATUS_LABEL[row.original.status as APStatus]}
            </Badge>
        ),
    },
];

export default function APTransactionsPage() {
    const searchParams = useSearchParams();
    const supplierId = searchParams.get('supplier') || '';
    const [records, setRecords] = useState<APRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    useEffect(() => {
        loadData();
    }, [typeFilter, statusFilter, fromDate, toDate, supplierId]);

    async function loadData() {
        setLoading(true);
        const filters: APFilters = {};
        if (supplierId) filters.supplier_id = supplierId;
        if (typeFilter !== 'ALL') filters.transaction_type = typeFilter as 'RECEIVABLE' | 'PAYABLE';
        if (statusFilter !== 'ALL') filters.status = statusFilter as APStatus;
        if (fromDate) filters.from_date = fromDate;
        if (toDate) filters.to_date = toDate;
        const result = await getAPRecords(filters);
        setRecords(result.data as APRecord[]);
        setLoading(false);
    }

    const totalAmount = records.reduce((s, r) => s + r.amount, 0);
    const totalPaid = records.reduce((s, r) => s + r.paid_amount, 0);

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">거래 내역</h1>
            <div className="flex flex-wrap gap-2">
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="유형" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="RECEIVABLE">미수금</SelectItem>
                        <SelectItem value="PAYABLE">미지급금</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="상태" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="OPEN">미결</SelectItem>
                        <SelectItem value="PARTIAL">부분결제</SelectItem>
                        <SelectItem value="PAID">완결</SelectItem>
                        <SelectItem value="OVERDUE">연체</SelectItem>
                    </SelectContent>
                </Select>
                <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-36"
                />
                <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-36"
                />
            </div>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>총 {records.length}건</span>
                <span>총액: {fmt(totalAmount)}</span>
                <span>결제: {fmt(totalPaid)}</span>
                <span>잔액: {fmt(totalAmount - totalPaid)}</span>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable columns={columns} data={records} loading={loading} />
            </div>
        </div>
    );
}
