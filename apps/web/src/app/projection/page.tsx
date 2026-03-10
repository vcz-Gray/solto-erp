'use client';

import { useState, useEffect } from 'react';
import { getProjectionComparison } from '@/actions/projections';
import { searchSeasons } from '@/actions/seasons';
import type { Projection, Brand } from '@solto/shared';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';

const BRANDS: { value: Brand; label: string }[] = [
    { value: 'MK', label: 'MK' },
    { value: 'COACH', label: 'Coach' },
];

const TYPE_LABEL: Record<string, string> = {
    BLANKET: 'Blanket',
    ACTUAL: 'Actual',
    VMI: 'VMI',
    MTO: 'MTO',
    GAORDER: 'GA Order',
};

const fmt = (n: number) => n.toLocaleString('ko-KR');

const columns: ColumnDef<Projection, unknown>[] = [
    {
        accessorKey: 'projection_type',
        header: '유형',
        cell: ({ row }) => (
            <Badge variant="outline" className="text-[10px]">
                {TYPE_LABEL[row.original.projection_type || ''] ||
                    row.original.projection_type ||
                    '-'}
            </Badge>
        ),
    },
    {
        id: 'product',
        header: '아이템',
        cell: ({ row }) => {
            const p = (row.original as unknown as Record<string, unknown>).products as Record<
                string,
                string
            > | null;
            return p?.canonical_name || '-';
        },
    },
    {
        id: 'color',
        header: '칼라',
        cell: ({ row }) => {
            const c = (row.original as unknown as Record<string, unknown>).colors as Record<
                string,
                string
            > | null;
            return c?.canonical_name || '-';
        },
    },
    {
        id: 'supplier',
        header: '업체',
        cell: ({ row }) => {
            const s = (row.original as unknown as Record<string, unknown>).suppliers as Record<
                string,
                string
            > | null;
            return s?.short_name || '-';
        },
    },
    {
        accessorKey: 'projected_quantity',
        header: '예상 수량',
        cell: ({ row }) => (
            <span className="text-right block font-medium">
                {fmt(row.original.projected_quantity)}
            </span>
        ),
    },
    {
        accessorKey: 'projected_amount',
        header: '예상 금액',
        cell: ({ row }) => (
            <span className="text-right block">
                {row.original.projected_amount ? fmt(row.original.projected_amount) : '-'}
            </span>
        ),
    },
    {
        accessorKey: 'plan_month',
        header: 'Plan Month',
        cell: ({ row }) => row.original.plan_month || '-',
    },
    {
        accessorKey: 'notes',
        header: '비고',
        cell: ({ row }) => (
            <span className="text-gray-400 max-w-[150px] truncate block">
                {row.original.notes || '-'}
            </span>
        ),
    },
];

export default function ProjectionPage() {
    const [brand, setBrand] = useState<Brand>('MK');
    const [seasonId, setSeasonId] = useState('');
    const [projections, setProjections] = useState<Projection[]>([]);
    const [summary, setSummary] = useState({ totalProjected: 0, totalOrdered: 0, totalShipped: 0 });
    const [loading, setLoading] = useState(false);
    const [seasons, setSeasons] = useState<{ id: string; code: string }[]>([]);

    useEffect(() => {
        async function loadSeasons() {
            const result = await searchSeasons({ brand, status: 'ACTIVE' }, 1, 100);
            if (result.success) {
                setSeasons(result.data.data.map((s) => ({ id: s.id, code: s.code })));
                if (result.data.data.length > 0 && !seasonId) setSeasonId(result.data.data[0]!.id);
            }
        }
        loadSeasons();
    }, [brand]);

    useEffect(() => {
        if (seasonId) loadData();
    }, [brand, seasonId]);

    async function loadData() {
        setLoading(true);
        const result = await getProjectionComparison(brand, seasonId);
        setProjections(result.projections);
        setSummary(result.summary);
        setLoading(false);
    }

    const achievementRate =
        summary.totalProjected > 0
            ? ((summary.totalOrdered / summary.totalProjected) * 100).toFixed(1)
            : '0.0';

    return (
        <div className="space-y-4 p-4">
            <h1 className="text-lg font-semibold">Projection 비교</h1>
            <div className="flex gap-1">
                {BRANDS.map((b) => (
                    <button
                        key={b.value}
                        onClick={() => setBrand(b.value)}
                        className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${brand === b.value ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                    >
                        {b.label}
                    </button>
                ))}
            </div>
            <div className="flex gap-2">
                <Select value={seasonId} onValueChange={setSeasonId}>
                    <SelectTrigger className="w-48">
                        <SelectValue placeholder="시즌 선택" />
                    </SelectTrigger>
                    <SelectContent>
                        {seasons.length === 0 && (
                            <SelectItem value="__none" disabled>
                                시즌 데이터 없음
                            </SelectItem>
                        )}
                        {seasons.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                                {s.code}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
                <Card>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">Projection 합계</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold">{fmt(summary.totalProjected)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">실제 오더</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold">{fmt(summary.totalOrdered)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">출고 완료</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold">{fmt(summary.totalShipped)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">달성률</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold">{achievementRate}%</p>
                    </CardContent>
                </Card>
            </div>
            <DataTable
                columns={columns}
                data={projections}
                loading={loading}
                emptyMessage={seasonId ? '데이터가 없습니다' : '시즌을 선택해주세요'}
            />
        </div>
    );
}
