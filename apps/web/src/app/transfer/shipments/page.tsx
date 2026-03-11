'use client';

import { useState, useEffect } from 'react';
import { getTransferShipments } from '@/actions/transfer';
import type { ColumnDef } from '@tanstack/react-table';
import { Badge, VirtualDataTable } from '@solto/ui';

const STATUS_LABELS: Record<string, string> = {
    DRAFT: '임시',
    CONFIRMED: '확정',
    CANCELLED: '취소',
};
const STATUS_COLORS: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-700',
    CONFIRMED: 'bg-green-100 text-green-700',
    CANCELLED: 'bg-red-100 text-red-700',
};

type ShipmentRow = Record<string, unknown>;

const fmt = (n: number) =>
    n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const columns: ColumnDef<ShipmentRow>[] = [
    {
        accessorKey: 'shipment_number',
        header: '출고번호',
        cell: ({ row }) => (
            <span className="text-xs font-medium">{row.original.shipment_number as string}</span>
        ),
    },
    {
        id: 'factory',
        header: '출고공장',
        cell: ({ row }) => {
            const factory = row.original.factories as Record<string, string> | null;
            return <span className="text-xs">{factory?.name || '-'}</span>;
        },
    },
    {
        id: 'destination_type',
        header: '유형',
        cell: ({ row }) => (
            <span className="text-xs">
                {row.original.destination_type === 'EXPORT' ? '해외' : '국내'}
            </span>
        ),
    },
    {
        accessorKey: 'shipment_date',
        header: '출고일',
        cell: ({ row }) => <span className="text-xs">{row.original.shipment_date as string}</span>,
    },
    {
        accessorKey: 'ship_method',
        header: '배송',
        cell: ({ row }) => (
            <span className="text-xs">{(row.original.ship_method as string) || '-'}</span>
        ),
    },
    {
        accessorKey: 'total_rolls',
        header: '롤수',
        cell: ({ row }) => (
            <span className="text-right text-xs block">
                {(row.original.total_rolls as number) || 0}
            </span>
        ),
    },
    {
        accessorKey: 'total_quantity',
        header: '총수량',
        cell: ({ row }) => (
            <span className="text-right text-xs block">
                {fmt((row.original.total_quantity as number) || 0)}
            </span>
        ),
    },
    {
        id: 'status',
        header: '상태',
        cell: ({ row }) => {
            const status = row.original.status as string;
            return (
                <Badge variant="outline" className={`text-[10px] ${STATUS_COLORS[status] || ''}`}>
                    {STATUS_LABELS[status] || status}
                </Badge>
            );
        },
    },
];

export default function TransferShipmentsPage() {
    const [shipments, setShipments] = useState<ShipmentRow[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        setLoading(true);
        const data = await getTransferShipments();
        setShipments(data as ShipmentRow[]);
        setLoading(false);
    }

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">전사지 출고 관리</h1>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={shipments}
                    loading={loading}
                    emptyMessage="출고 내역이 없습니다"
                />
            </div>
        </div>
    );
}
