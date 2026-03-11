'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getBSRecords } from '@/actions/bs';
import type { BSRecord, BSFilters, Brand, RecordType } from '@solto/shared';
import {
    Card,
    CardContent,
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
    DRAFT: { label: '초안', variant: 'secondary' },
    SUBMITTED: { label: '제출', variant: 'outline' },
    MANAGER_APPROVED: { label: '차장승인', variant: 'default' },
    APPROVED: { label: '승인완료', variant: 'default' },
    REJECTED: { label: '반려', variant: 'destructive' },
};

export default function BSListPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const tabParam = searchParams.get('tab') || 'OFFICIAL';
    const [tab, setTab] = useState<RecordType>(tabParam as RecordType);
    const [records, setRecords] = useState<BSRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<BSFilters>({
        page: 1,
        pageSize: 20,
        sortField: 'processed_date',
        sortDirection: 'desc',
    });

    const fetchData = useCallback(async () => {
        setLoading(true);
        const result = await getBSRecords({
            region: filters.region,
            brand: filters.brand,
            approval_status: filters.approval_status,
            date_from: filters.date_from,
            date_to: filters.date_to,
            page: filters.page,
            pageSize: filters.pageSize,
        });
        setRecords(result.data as BSRecord[]);
        setTotal(result.total);
        setLoading(false);
    }, [filters, tab]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    function switchTab(t: RecordType) {
        setTab(t);
        setFilters({ ...filters, page: 1 });
        router.replace(`/bs?tab=${t}`);
    }

    const totalPages = Math.ceil(total / (filters.pageSize || 20));
    const fmt = (n: number | null, currency?: string) => {
        if (n == null) return '-';
        const prefix = currency === 'KRW' ? '₩' : '$';
        return (
            prefix +
            n.toLocaleString('en-US', {
                minimumFractionDigits: currency === 'KRW' ? 0 : 2,
                maximumFractionDigits: currency === 'KRW' ? 0 : 2,
            })
        );
    };

    const sumBuying = records.reduce((s, r) => s + (r.buying_amount || 0), 0);
    const sumSelling = records.reduce((s, r) => s + (r.selling_amount || 0), 0);
    const sumMargin = records.reduce((s, r) => s + (r.margin || 0), 0);

    const columns: ColumnDef<BSRecord, unknown>[] = [
        {
            accessorKey: 'processed_date',
            header: '처리일',
            cell: ({ row }) => row.original.processed_date || '-',
        },
        {
            accessorKey: 'supplier_name',
            header: '업체',
            cell: ({ row }) => row.original.supplier_name || '-',
        },
        { accessorKey: 'brand', header: '브랜드' },
        {
            accessorKey: 'region',
            header: '지역',
            cell: ({ row }) => (row.original.region === 'KOREA' ? '한국' : '베트남'),
        },
        {
            accessorKey: 'category',
            header: '구분',
            cell: ({ row }) => (row.original.category === 'BULK' ? '일반' : '샘플'),
        },
        {
            accessorKey: 'buying_amount',
            header: '매입',
            cell: ({ row }) => (
                <span className="text-right block">
                    {fmt(row.original.buying_amount, row.original.currency)}
                </span>
            ),
        },
        {
            accessorKey: 'selling_amount',
            header: '매출',
            cell: ({ row }) => (
                <span className="text-right block">
                    {fmt(row.original.selling_amount, row.original.currency)}
                </span>
            ),
        },
        {
            accessorKey: 'margin',
            header: '마진',
            cell: ({ row }) => (
                <span className="text-right block">
                    {fmt(row.original.margin, row.original.currency)}
                </span>
            ),
        },
        { accessorKey: 'currency', header: '통화' },
        {
            accessorKey: 'approval_status',
            header: '결재',
            cell: ({ row }) => {
                const b = STATUS_BADGE[row.original.approval_status] ?? {
                    label: row.original.approval_status,
                    variant: 'secondary' as const,
                };
                return <Badge variant={b.variant}>{b.label}</Badge>;
            },
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">B&S 장부</h1>
            <div className="flex gap-2">
                <Button
                    variant={tab === 'OFFICIAL' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => switchTab('OFFICIAL')}
                >
                    Official
                </Button>
                <Button
                    variant={tab === 'INTERNAL' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => switchTab('INTERNAL')}
                >
                    Internal
                </Button>
            </div>
            <Card>
                <CardContent className="pt-4">
                    <div className="grid grid-cols-6 gap-3">
                        <Input
                            placeholder="업체명 검색"
                            value={filters.search || ''}
                            onChange={(e) =>
                                setFilters({ ...filters, search: e.target.value, page: 1 })
                            }
                        />
                        <Select
                            value={filters.region || 'all'}
                            onValueChange={(v) =>
                                setFilters({
                                    ...filters,
                                    region: v === 'all' ? undefined : (v as 'KOREA' | 'VIETNAM'),
                                    page: 1,
                                })
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="지역" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">전체</SelectItem>
                                <SelectItem value="KOREA">한국</SelectItem>
                                <SelectItem value="VIETNAM">베트남</SelectItem>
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
                            value={filters.approval_status || 'all'}
                            onValueChange={(v) =>
                                setFilters({
                                    ...filters,
                                    approval_status:
                                        v === 'all'
                                            ? undefined
                                            : (v as BSFilters['approval_status']),
                                    page: 1,
                                })
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="결재상태" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">전체</SelectItem>
                                <SelectItem value="DRAFT">초안</SelectItem>
                                <SelectItem value="SUBMITTED">제출</SelectItem>
                                <SelectItem value="MANAGER_APPROVED">차장승인</SelectItem>
                                <SelectItem value="APPROVED">승인완료</SelectItem>
                                <SelectItem value="REJECTED">반려</SelectItem>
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
                <VirtualDataTable columns={columns} data={records} loading={loading} />
            </div>
            <div className="flex items-center justify-between text-xs">
                <div className="flex gap-4 text-gray-600">
                    <span>매입 합계: {fmt(sumBuying)}</span>
                    <span>매출 합계: {fmt(sumSelling)}</span>
                    <span>마진 합계: {fmt(sumMargin)}</span>
                </div>
                {totalPages > 1 && (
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
                )}
            </div>
        </div>
    );
}
