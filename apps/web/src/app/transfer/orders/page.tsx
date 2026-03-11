'use client';

import { useState, useEffect } from 'react';
import { getTransferOrders, updateOrderStatus } from '@/actions/transfer';
import type { TransferOrder, TransferOrderStatus, TransferOrderFilters } from '@solto/shared';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';

const STATUS_LABELS: Record<string, string> = {
    ORDERED: '발주',
    PRODUCING: '제작중',
    COMPLETED: '완료',
};
const STATUS_COLORS: Record<string, string> = {
    ORDERED: 'bg-gray-100 text-gray-700',
    PRODUCING: 'bg-blue-100 text-blue-700',
    COMPLETED: 'bg-green-100 text-green-700',
};

const fmt = (n: number) =>
    n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function TransferOrdersPage() {
    const [orders, setOrders] = useState<TransferOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('ALL');

    useEffect(() => {
        loadData();
    }, [statusFilter]);

    async function loadData() {
        setLoading(true);
        const filters: TransferOrderFilters = {};
        if (statusFilter !== 'ALL') filters.order_status = statusFilter as TransferOrderStatus;
        const data = await getTransferOrders(filters);
        setOrders(data);
        setLoading(false);
    }

    async function handleStatusChange(id: string, status: TransferOrderStatus) {
        await updateOrderStatus(id, status);
        await loadData();
    }

    const columns: ColumnDef<TransferOrder>[] = [
        {
            accessorKey: 'order_number',
            header: '발주번호',
            cell: ({ row }) => (
                <span className="text-xs font-medium">{row.original.order_number}</span>
            ),
        },
        {
            id: 'product',
            header: '아이템',
            cell: ({ row }) => {
                const product = (row.original as { products?: { canonical_name?: string } | null })
                    .products;
                return <span className="text-xs">{product?.canonical_name || '-'}</span>;
            },
        },
        {
            id: 'color',
            header: '칼라',
            cell: ({ row }) => {
                const color = (row.original as { colors?: { canonical_name?: string } | null })
                    .colors;
                return <span className="text-xs">{color?.canonical_name || '-'}</span>;
            },
        },
        {
            accessorKey: 'p_code',
            header: 'P코드',
            cell: ({ row }) => <span className="text-xs">{row.original.p_code || '-'}</span>,
        },
        {
            accessorKey: 'quantity',
            header: '수량',
            cell: ({ row }) => (
                <span className="text-right text-xs block">{fmt(row.original.quantity)}</span>
            ),
        },
        {
            accessorKey: 'plate_count',
            header: '도수',
            cell: ({ row }) => <span className="text-xs">{row.original.plate_count || '-'}</span>,
        },
        {
            accessorKey: 'order_status',
            header: '상태',
            cell: ({ row }) => (
                <Select
                    value={row.original.order_status}
                    onValueChange={(v) =>
                        handleStatusChange(row.original.id, v as TransferOrderStatus)
                    }
                >
                    <SelectTrigger className="h-6 w-20 text-[10px]">
                        <Badge
                            variant="outline"
                            className={`${STATUS_COLORS[row.original.order_status]} text-[10px]`}
                        >
                            {STATUS_LABELS[row.original.order_status]}
                        </Badge>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ORDERED">발주</SelectItem>
                        <SelectItem value="PRODUCING">제작중</SelectItem>
                        <SelectItem value="COMPLETED">완료</SelectItem>
                    </SelectContent>
                </Select>
            ),
        },
        {
            accessorKey: 'ordered_at',
            header: '발주일',
            cell: ({ row }) => <span className="text-xs">{row.original.ordered_at}</span>,
        },
        {
            accessorKey: 'completed_at',
            header: '완료일',
            cell: ({ row }) => <span className="text-xs">{row.original.completed_at || '-'}</span>,
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">전사지 발주 관리</h1>
            <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-28">
                        <SelectValue placeholder="상태" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="ORDERED">발주</SelectItem>
                        <SelectItem value="PRODUCING">제작중</SelectItem>
                        <SelectItem value="COMPLETED">완료</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={orders}
                    loading={loading}
                    emptyMessage="발주 내역이 없습니다"
                />
            </div>
        </div>
    );
}
