'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getPIDocuments } from '@/actions/pi';
import type { PIDocument, PIFilters } from '@solto/shared';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Card,
    CardContent,
    Button,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Badge,
    VirtualDataTable,
} from '@solto/ui';

const STATUS_BADGE: Record<
    string,
    { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
    DRAFT: { label: '초안', variant: 'secondary' },
    CONFIRMED: { label: '확인', variant: 'outline' },
    SENT: { label: '발송', variant: 'default' },
    RESENT: { label: '재발송', variant: 'default' },
};

const fmt = (n: number) =>
    n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const columns: ColumnDef<PIDocument>[] = [
    {
        accessorKey: 'pi_number',
        header: 'PI 번호',
        cell: ({ row }) => <span className="text-xs font-medium">{row.original.pi_number}</span>,
    },
    {
        id: 'supplier',
        header: '업체',
        cell: ({ row }) => {
            const pi = row.original as { suppliers?: { name: string } };
            return <span className="text-xs">{pi.suppliers?.name || '-'}</span>;
        },
    },
    {
        accessorKey: 'brand',
        header: '브랜드',
        cell: ({ row }) => <span className="text-xs">{row.original.brand}</span>,
    },
    {
        accessorKey: 'created_at',
        header: '발행일',
        cell: ({ row }) => (
            <span className="text-xs">{row.original.created_at?.split('T')[0]}</span>
        ),
    },
    {
        accessorKey: 'total_lines',
        header: '라인 수',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{row.original.total_lines}</span>
        ),
    },
    {
        accessorKey: 'total_amount',
        header: '총 금액',
        cell: ({ row }) => (
            <span className="text-right text-xs block">${fmt(row.original.total_amount ?? 0)}</span>
        ),
    },
    {
        accessorKey: 'document_format',
        header: '형식',
        cell: ({ row }) => <span className="text-xs">{row.original.document_format}</span>,
    },
    {
        accessorKey: 'status',
        header: '상태',
        cell: ({ row }) => {
            const badge = STATUS_BADGE[row.original.status ?? ''] ?? {
                label: row.original.status ?? '',
                variant: 'secondary' as const,
            };
            return (
                <Badge variant={badge.variant} className="text-xs">
                    {badge.label}
                </Badge>
            );
        },
    },
];

export default function PIHistoryPage() {
    const router = useRouter();
    const [data, setData] = useState<PIDocument[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<PIFilters>({ page: 1, pageSize: 20 });

    useEffect(() => {
        loadData();
    }, [filters]);

    async function loadData() {
        setLoading(true);
        const result = await getPIDocuments(filters);
        setData(result.data);
        setTotal(result.total);
        setLoading(false);
    }

    const totalPages = Math.ceil(total / (filters.pageSize || 20));

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">PI 이력</h1>
                <Button variant="outline" size="sm" onClick={() => router.push('/pi')}>
                    PI 대상 목록
                </Button>
            </div>

            <div className="flex gap-2">
                <Input
                    placeholder="PI 번호 검색"
                    value={filters.search || ''}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
                    className="w-48"
                />
                <Select
                    value={filters.status || 'ALL'}
                    onValueChange={(v) =>
                        setFilters({
                            ...filters,
                            status: v === 'ALL' ? undefined : (v as PIFilters['status']),
                            page: 1,
                        })
                    }
                >
                    <SelectTrigger className="w-28">
                        <SelectValue placeholder="상태" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="DRAFT">초안</SelectItem>
                        <SelectItem value="CONFIRMED">확인</SelectItem>
                        <SelectItem value="SENT">발송</SelectItem>
                        <SelectItem value="RESENT">재발송</SelectItem>
                    </SelectContent>
                </Select>
                <Select
                    value={filters.brand || 'ALL'}
                    onValueChange={(v) =>
                        setFilters({
                            ...filters,
                            brand: v === 'ALL' ? undefined : (v as PIFilters['brand']),
                            page: 1,
                        })
                    }
                >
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
                    data={data}
                    loading={loading}
                    emptyMessage="PI 이력이 없습니다"
                />
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={filters.page === 1}
                        onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
                    >
                        이전
                    </Button>
                    <span className="text-xs text-gray-500">
                        {filters.page} / {totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={filters.page === totalPages}
                        onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
                    >
                        다음
                    </Button>
                </div>
            )}
        </div>
    );
}
