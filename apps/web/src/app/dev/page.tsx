'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getDevelopmentRecords, getDevStatusCounts } from '@/actions/development';
import { getActiveSeasons } from '@/actions/master-data';
import type { DevFilters, Brand, Season, DevStatus } from '@solto/shared';

interface DevelopmentRecord {
    id: string;
    item_name: string | null;
    t_code: string | null;
    p_code: string | null;
    design_code: string | null;
    dev_status: string | null;
    test_physical: string | null;
    test_chemical: string | null;
    updated_at: string | null;
}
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

const STATUS_LABELS: Record<DevStatus, string> = {
    DEVELOPING: '개발중',
    SAMPLE: '샘플',
    CONFIRM_PENDING: '컨펌대기',
    CONFIRMED: '컨펌완료',
    PRODUCTION: '양산',
};
const STATUS_COLORS: Record<DevStatus, string> = {
    DEVELOPING: 'bg-blue-100 text-blue-700',
    SAMPLE: 'bg-yellow-100 text-yellow-700',
    CONFIRM_PENDING: 'bg-orange-100 text-orange-700',
    CONFIRMED: 'bg-green-100 text-green-700',
    PRODUCTION: 'bg-purple-100 text-purple-700',
};

const columns: ColumnDef<DevelopmentRecord, unknown>[] = [
    {
        accessorKey: 'item_name',
        header: '아이템명',
        cell: ({ row }) => (
            <Link href={`/dev/${row.original.id}`} className="text-blue-600 hover:underline">
                {row.original.item_name || '-'}
            </Link>
        ),
    },
    { accessorKey: 't_code', header: 'T코드', cell: ({ row }) => row.original.t_code || '-' },
    { accessorKey: 'p_code', header: 'P코드', cell: ({ row }) => row.original.p_code || '-' },
    {
        accessorKey: 'design_code',
        header: '디자인코드',
        cell: ({ row }) => row.original.design_code || '-',
    },
    {
        accessorKey: 'dev_status',
        header: '상태',
        cell: ({ row }) => (
            <Badge
                variant="outline"
                className={`text-[10px] ${STATUS_COLORS[row.original.dev_status as DevStatus] ?? ''}`}
            >
                {STATUS_LABELS[row.original.dev_status as DevStatus] ?? row.original.dev_status}
            </Badge>
        ),
    },
    {
        accessorKey: 'test_physical',
        header: '물성',
        cell: ({ row }) => row.original.test_physical || '-',
    },
    {
        accessorKey: 'test_chemical',
        header: '화학',
        cell: ({ row }) => row.original.test_chemical || '-',
    },
    {
        accessorKey: 'updated_at',
        header: '수정일',
        cell: ({ row }) => new Date(row.original.updated_at ?? '').toLocaleDateString('ko-KR'),
    },
];

export default function DevChartPage() {
    const [brand, setBrand] = useState<Brand>('MK');
    const [records, setRecords] = useState<DevelopmentRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<DevFilters>({ brand: 'MK', page: 1, pageSize: 20 });

    useEffect(() => {
        loadData();
    }, [filters]);
    useEffect(() => {
        setFilters((f) => ({ ...f, brand, page: 1 }));
    }, [brand]);

    async function loadData() {
        setLoading(true);
        const [result, seasonData, counts] = await Promise.all([
            getDevelopmentRecords(filters),
            getActiveSeasons(),
            getDevStatusCounts(),
        ]);
        setRecords(result.data);
        setTotal(result.total);
        setSeasons(seasonData);
        setStatusCounts(counts);
        setLoading(false);
    }

    const totalPages = Math.ceil(total / (filters.pageSize || 20));

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">개발차트</h1>
            <div className="flex gap-1 border-b">
                {(['MK', 'COACH', 'KS'] as Brand[]).map((b) => (
                    <button
                        key={b}
                        onClick={() => setBrand(b)}
                        className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${brand === b ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        {b}
                    </button>
                ))}
            </div>
            <div className="flex gap-2 flex-wrap">
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                    <button
                        key={key}
                        onClick={() =>
                            setFilters((f) => ({
                                ...f,
                                dev_status: f.dev_status === key ? undefined : (key as DevStatus),
                                page: 1,
                            }))
                        }
                        className={`rounded-full px-3 py-1 text-xs font-medium ${filters.dev_status === key ? STATUS_COLORS[key as DevStatus] : 'bg-gray-100 text-gray-600'}`}
                    >
                        {label} ({statusCounts[key] || 0})
                    </button>
                ))}
            </div>
            <div className="flex gap-2">
                <Input
                    placeholder="아이템명/T코드/P코드 검색"
                    value={filters.search || ''}
                    onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
                    className="w-56"
                />
                <Select
                    value={filters.season_id || 'ALL'}
                    onValueChange={(v) =>
                        setFilters((f) => ({
                            ...f,
                            season_id: v === 'ALL' ? undefined : v,
                            page: 1,
                        }))
                    }
                >
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="시즌" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        {seasons.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                                {s.code}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable columns={columns} data={records} loading={loading} />
            </div>
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={filters.page === 1}
                        onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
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
                        onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
                    >
                        다음
                    </Button>
                </div>
            )}
        </div>
    );
}
