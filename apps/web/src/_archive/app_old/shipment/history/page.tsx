'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getShipments } from '@/actions/shipment';
import { getActiveFactories } from '@/actions/factories';
import { getActiveSeasons } from '@/actions/master-data';
import type { Shipment, ShipmentFilters, Brand, Factory, Season } from '@solto/shared';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const STATUS_BADGE: Record<
    string,
    { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
    CONFIRMED: { label: '확정', variant: 'default' },
    CANCELLED: { label: '취소', variant: 'destructive' },
    DRAFT: { label: '임시', variant: 'secondary' },
};

const fmt = (n: number) =>
    n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const columns: ColumnDef<Shipment, unknown>[] = [
    {
        accessorKey: 'invoice_number',
        header: '인보이스 번호',
        cell: ({ row }) => (
            <span className="font-medium">{row.original.invoice_number || '-'}</span>
        ),
    },
    {
        accessorKey: 'shipment_date',
        header: '출고일',
        cell: ({ row }) => row.original.shipment_date || '-',
    },
    {
        id: 'factory',
        header: '공장',
        cell: ({ row }) => {
            const f = (row.original as { factories?: { name: string } | null }).factories;
            return f?.name || '-';
        },
    },
    { accessorKey: 'brand', header: '브랜드' },
    {
        accessorKey: 'ship_method',
        header: '배송',
        cell: ({ row }) => row.original.ship_method || '-',
    },
    {
        accessorKey: 'total_quantity',
        header: '수량',
        cell: ({ row }) => (
            <span className="text-right block">{fmt(row.original.total_quantity ?? 0)}</span>
        ),
    },
    {
        accessorKey: 'total_rolls',
        header: '롤',
        cell: ({ row }) => (
            <span className="text-right block">{row.original.total_rolls ?? '-'}</span>
        ),
    },
    {
        accessorKey: 'total_buying_amount',
        header: '매입액',
        cell: ({ row }) => (
            <span className="text-right block">{fmt(row.original.total_buying_amount ?? 0)}</span>
        ),
    },
    {
        accessorKey: 'total_selling_amount',
        header: '매출액',
        cell: ({ row }) => (
            <span className="text-right block">{fmt(row.original.total_selling_amount ?? 0)}</span>
        ),
    },
    {
        accessorKey: 'status',
        header: '상태',
        cell: ({ row }) => {
            const b = STATUS_BADGE[row.original.status ?? ''] ?? {
                label: row.original.status ?? '',
                variant: 'secondary' as const,
            };
            return <Badge variant={b.variant}>{b.label}</Badge>;
        },
    },
];

export default function ShipmentHistoryPage() {
    const router = useRouter();
    const [shipments, setShipments] = useState<Shipment[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [factories, setFactories] = useState<Factory[]>([]);
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [filters, setFilters] = useState<ShipmentFilters>({
        page: 1,
        pageSize: 20,
        sortField: 'shipment_date',
        sortDirection: 'desc',
    });

    useEffect(() => {
        Promise.all([getActiveFactories(), getActiveSeasons()]).then(([f, s]) => {
            setFactories(f);
            setSeasons(s);
        });
    }, []);

    const fetchData = useCallback(async () => {
        setLoading(true);
        const result = await getShipments(filters);
        setShipments(result.data);
        setTotal(result.total);
        setLoading(false);
    }, [filters]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const totalPages = Math.ceil(total / (filters.pageSize || 20));

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">출고 이력</h1>
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">필터</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-6 gap-3">
                        <Input
                            placeholder="인보이스 번호 검색"
                            value={filters.search || ''}
                            onChange={(e) =>
                                setFilters({ ...filters, search: e.target.value, page: 1 })
                            }
                        />
                        <Select
                            value={filters.factory_id || 'all'}
                            onValueChange={(v) =>
                                setFilters({
                                    ...filters,
                                    factory_id: v === 'all' ? undefined : v,
                                    page: 1,
                                })
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="공장" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">전체 공장</SelectItem>
                                {factories.map((f) => (
                                    <SelectItem key={f.id} value={f.id}>
                                        {f.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select
                            value={filters.brand || 'all'}
                            onValueChange={(v) =>
                                setFilters({
                                    ...filters,
                                    brand: v === 'all' ? undefined : (v as Brand),
                                    page: 1,
                                })
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="브랜드" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">전체</SelectItem>
                                <SelectItem value="MK">MK</SelectItem>
                                <SelectItem value="COACH">Coach</SelectItem>
                                <SelectItem value="KS">KS</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select
                            value={filters.season_id || 'all'}
                            onValueChange={(v) =>
                                setFilters({
                                    ...filters,
                                    season_id: v === 'all' ? undefined : v,
                                    page: 1,
                                })
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="시즌" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">전체</SelectItem>
                                {seasons.map((s) => (
                                    <SelectItem key={s.id} value={s.id}>
                                        {s.code}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Input
                            type="date"
                            value={filters.date_from || ''}
                            onChange={(e) =>
                                setFilters({
                                    ...filters,
                                    date_from: e.target.value || undefined,
                                    page: 1,
                                })
                            }
                        />
                        <Input
                            type="date"
                            value={filters.date_to || ''}
                            onChange={(e) =>
                                setFilters({
                                    ...filters,
                                    date_to: e.target.value || undefined,
                                    page: 1,
                                })
                            }
                        />
                    </div>
                </CardContent>
            </Card>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={shipments}
                    loading={loading}
                    emptyMessage="출고 이력이 없습니다"
                />
            </div>
            {totalPages > 1 && (
                <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">총 {total}건</span>
                    <div className="flex gap-1">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={filters.page === 1}
                            onClick={() =>
                                setFilters({ ...filters, page: (filters.page || 1) - 1 })
                            }
                        >
                            이전
                        </Button>
                        <span className="flex items-center px-2">
                            {filters.page} / {totalPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={filters.page === totalPages}
                            onClick={() =>
                                setFilters({ ...filters, page: (filters.page || 1) + 1 })
                            }
                        >
                            다음
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
