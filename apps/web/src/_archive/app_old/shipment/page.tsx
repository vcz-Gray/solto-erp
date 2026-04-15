'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getShipmentTargets } from '@/actions/shipment';
import type { ShipmentTargetLine, Brand } from '@solto/shared';
import {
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

const fmt = (n: number) =>
    n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function ShipmentTargetsPage() {
    const router = useRouter();
    const [lines, setLines] = useState<ShipmentTargetLine[]>([]);
    const [loading, setLoading] = useState(true);
    const [brandFilter, setBrandFilter] = useState('ALL');
    const [search, setSearch] = useState('');

    useEffect(() => {
        loadData();
    }, [brandFilter, search]);

    async function loadData() {
        setLoading(true);
        const data = await getShipmentTargets({
            brand: brandFilter !== 'ALL' ? (brandFilter as Brand) : undefined,
            search: search || undefined,
        });
        setLines(data);
        setLoading(false);
    }

    const today = new Date().toISOString().split('T')[0] as string;

    const columns: ColumnDef<ShipmentTargetLine, unknown>[] = [
        {
            accessorKey: 'po_number',
            header: 'PO번호',
            cell: ({ row }) => row.original.po_number || '-',
        },
        {
            accessorKey: 'supplier_name',
            header: '업체',
            cell: ({ row }) => row.original.supplier_name || '-',
        },
        {
            accessorKey: 'product_name',
            header: '제품',
            cell: ({ row }) => row.original.product_name || '-',
        },
        {
            accessorKey: 'color_name',
            header: '칼라',
            cell: ({ row }) => row.original.color_name || '-',
        },
        {
            accessorKey: 'quantity',
            header: '주문수량',
            cell: ({ row }) => (
                <span className="text-right block">{fmt(row.original.quantity)}</span>
            ),
        },
        {
            accessorKey: 'shipped_quantity',
            header: '기출고',
            cell: ({ row }) => (
                <span className="text-right block">{fmt(row.original.shipped_quantity)}</span>
            ),
        },
        {
            accessorKey: 'open_quantity',
            header: '미출고',
            cell: ({ row }) => (
                <span className="text-right block font-medium">
                    {fmt(row.original.open_quantity)}
                </span>
            ),
        },
        {
            accessorKey: 'supplier_requested_etd',
            header: '납기일',
            cell: ({ row }) => row.original.supplier_requested_etd || '-',
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">출고 예정</h1>
                <div className="flex gap-2">
                    <Button size="sm" onClick={() => router.push('/shipment/new')}>
                        출고 등록
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push('/shipment/history')}
                    >
                        출고 이력
                    </Button>
                </div>
            </div>
            <div className="flex gap-2">
                <Input
                    placeholder="업체/PO 검색"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-48"
                />
                <Select value={brandFilter} onValueChange={setBrandFilter}>
                    <SelectTrigger className="w-28">
                        <SelectValue placeholder="브랜드" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="MK">MK</SelectItem>
                        <SelectItem value="COACH">Coach</SelectItem>
                        <SelectItem value="KS">KS</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={lines}
                    loading={loading}
                    emptyMessage="미출고 건이 없습니다"
                />
            </div>
        </div>
    );
}
