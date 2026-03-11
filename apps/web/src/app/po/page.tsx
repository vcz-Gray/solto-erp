'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { getPurchaseOrders } from '@/actions/po';
import type { PurchaseOrder, POStatus, Brand } from '@solto/shared';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Badge,
    Button,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Skeleton,
    VirtualDataTable,
} from '@solto/ui';

const STATUS_COLORS: Record<POStatus, string> = {
    RECEIVED: 'bg-gray-100 text-gray-700',
    PARSING: 'bg-blue-100 text-blue-700',
    PARSED: 'bg-yellow-100 text-yellow-700',
    CONFIRMED: 'bg-green-100 text-green-700',
    REJECTED: 'bg-red-100 text-red-700',
};

const STATUS_LABELS: Record<POStatus, string> = {
    RECEIVED: '수신',
    PARSING: '파싱 중',
    PARSED: '파싱 완료',
    CONFIRMED: '확인 완료',
    REJECTED: '거부',
};

function ConfidenceBadge({ confidence }: { confidence: number | null }) {
    if (confidence === null || confidence === undefined)
        return <span className="text-gray-400">-</span>;
    const pct = Math.round(confidence * 100);
    const color =
        confidence >= 0.85
            ? 'bg-green-100 text-green-700'
            : confidence >= 0.7
              ? 'bg-yellow-100 text-yellow-700'
              : 'bg-red-100 text-red-700';
    return <Badge className={color}>{pct}%</Badge>;
}

export default function POListPage() {
    const [data, setData] = useState<PurchaseOrder[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [brandFilter, setBrandFilter] = useState<string>('all');
    const [page, setPage] = useState(1);

    const fetchData = useCallback(async () => {
        setLoading(true);
        const filters: Record<string, unknown> = { page, pageSize: 20 };
        if (statusFilter !== 'all') filters.status = statusFilter;
        if (brandFilter !== 'all') filters.brand = brandFilter;
        if (search) filters.search = search;
        const result = await getPurchaseOrders(filters as never);
        setData(result.data);
        setTotal(result.total);
        setLoading(false);
    }, [page, statusFilter, brandFilter, search]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const columns: ColumnDef<PurchaseOrder>[] = [
        {
            accessorKey: 'po_number',
            header: 'PO 번호',
            cell: ({ row }) => (
                <Link
                    href={`/po/${row.original.id}`}
                    className="text-blue-600 hover:underline font-medium"
                >
                    {row.original.po_number}
                </Link>
            ),
        },
        {
            accessorKey: 'brand',
            header: '브랜드',
            cell: ({ row }) => <Badge variant="outline">{row.original.brand}</Badge>,
        },
        { accessorKey: 'received_date', header: '수신일' },
        {
            accessorKey: 'parse_method',
            header: '파싱 방법',
            cell: ({ row }) => row.original.parse_method || '-',
        },
        {
            accessorKey: 'parse_confidence',
            header: '신뢰도',
            cell: ({ row }) => <ConfidenceBadge confidence={row.original.parse_confidence} />,
        },
        {
            accessorKey: 'total_lines',
            header: '라인 수',
            cell: ({ row }) => row.original.total_lines ?? '-',
        },
        {
            accessorKey: 'status',
            header: '상태',
            cell: ({ row }) => {
                const s = row.original.status as POStatus;
                return <Badge className={STATUS_COLORS[s] ?? ''}>{STATUS_LABELS[s] ?? s}</Badge>;
            },
        },
    ];

    // 상태별 건수 요약
    const statusCounts = data.reduce(
        (acc, po) => {
            const s = po.status ?? 'UNKNOWN';
            acc[s] = (acc[s] || 0) + 1;
            return acc;
        },
        {} as Record<string, number>,
    );

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">PO 관리</h1>
                <Link href="/po/upload">
                    <Button size="sm">PO 업로드</Button>
                </Link>
            </div>

            {/* 상태 요약 카드 */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['RECEIVED', 'PARSING', 'PARSED', 'CONFIRMED'] as POStatus[]).map((s) => (
                    <Card key={s} className="cursor-pointer" onClick={() => setStatusFilter(s)}>
                        <CardHeader className="p-3 pb-1">
                            <CardTitle className="text-xs text-gray-500">
                                {STATUS_LABELS[s]}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-3 pt-0">
                            <p className="text-xl font-bold">{statusCounts[s] || 0}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* 필터 */}
            <div className="flex flex-wrap gap-2">
                <Input
                    placeholder="PO 번호 검색..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-48"
                />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="상태" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">전체</SelectItem>
                        {Object.entries(STATUS_LABELS).map(([k, v]) => (
                            <SelectItem key={k} value={k}>
                                {v}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select value={brandFilter} onValueChange={setBrandFilter}>
                    <SelectTrigger className="w-28">
                        <SelectValue placeholder="브랜드" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">전체</SelectItem>
                        <SelectItem value="MK">MK</SelectItem>
                        <SelectItem value="COACH">Coach</SelectItem>
                        <SelectItem value="KS">KS</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* 테이블 */}
            {loading ? (
                <div className="space-y-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <Skeleton key={i} className="h-10 w-full" />
                    ))}
                </div>
            ) : data.length === 0 ? (
                <div className="py-12 text-center text-sm text-gray-500">
                    등록된 PO가 없습니다. PO를 업로드하거나 Gmail 자동 수집을 설정하세요.
                </div>
            ) : (
                <div className="flex-1 min-h-0">
                    <VirtualDataTable columns={columns} data={data} />
                </div>
            )}

            {/* 페이지네이션 */}
            {total > 20 && (
                <div className="flex items-center justify-center gap-2">
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                    >
                        이전
                    </Button>
                    <span className="text-xs text-gray-500">
                        {page} / {Math.ceil(total / 20)}
                    </span>
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={page >= Math.ceil(total / 20)}
                        onClick={() => setPage(page + 1)}
                    >
                        다음
                    </Button>
                </div>
            )}
        </div>
    );
}
