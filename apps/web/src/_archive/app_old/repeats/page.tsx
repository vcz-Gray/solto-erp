'use client';

import { useState, useEffect } from 'react';
import { getRepeatPatterns } from '@/actions/repeats';
import type { RepeatPattern } from '@solto/shared';
import {
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const STATUS_MAP: Record<string, { label: string; color: string }> = {
    ANALYZING: { label: '분석중', color: 'bg-gray-100 text-gray-700' },
    GENERATING: { label: '생성중', color: 'bg-yellow-100 text-yellow-700' },
    PREVIEW: { label: '미리보기', color: 'bg-blue-100 text-blue-700' },
    CONFIRMED: { label: '컨펌', color: 'bg-green-100 text-green-700' },
    REJECTED: { label: '반려', color: 'bg-red-100 text-red-700' },
};

const columns: ColumnDef<RepeatPattern, unknown>[] = [
    {
        id: 'design_code',
        header: '도안코드',
        cell: ({ row }) => {
            const d = (row.original as { design_images?: { design_code?: string } | null })
                .design_images;
            return d?.design_code || '-';
        },
    },
    {
        id: 'brand',
        header: '브랜드',
        cell: ({ row }) => {
            const d = (row.original as { design_images?: { brand?: string } | null }).design_images;
            return d?.brand || '-';
        },
    },
    { accessorKey: 'version', header: '버전', cell: ({ row }) => `v${row.original.version ?? 0}` },
    {
        accessorKey: 'status',
        header: '상태',
        cell: ({ row }) => {
            const st = STATUS_MAP[row.original.status ?? ''] || STATUS_MAP.ANALYZING!;
            return <Badge className={`text-[10px] ${st.color}`}>{st.label}</Badge>;
        },
    },
    {
        accessorKey: 'generation_type',
        header: '생성 유형',
        cell: ({ row }) => (row.original.generation_type === 'AUTO' ? '자동' : '외주'),
    },
    {
        accessorKey: 'created_at',
        header: '생성일',
        cell: ({ row }) =>
            row.original.created_at
                ? new Date(row.original.created_at).toLocaleDateString('ko-KR')
                : '-',
    },
    {
        id: 'confirmed_at',
        header: '컨펌일',
        cell: ({ row }) =>
            row.original.confirmed_at
                ? new Date(row.original.confirmed_at).toLocaleDateString('ko-KR')
                : '-',
    },
];

export default function RepeatsPage() {
    const [patterns, setPatterns] = useState<RepeatPattern[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [genFilter, setGenFilter] = useState('ALL');

    useEffect(() => {
        loadData();
    }, [statusFilter, genFilter]);

    async function loadData() {
        setLoading(true);
        const filters: { status?: string; generation_type?: string } = {};
        if (statusFilter !== 'ALL') filters.status = statusFilter;
        if (genFilter !== 'ALL') filters.generation_type = genFilter;
        const data = await getRepeatPatterns(filters);
        setPatterns(data);
        setLoading(false);
    }

    const confirmed = patterns.filter((p) => p.status === 'CONFIRMED').length;
    const autoCount = patterns.filter((p) => p.generation_type === 'AUTO').length;

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">리핏 이력</h1>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>전체 {patterns.length}건</span>
                <span>컨펌 {confirmed}건</span>
                <span>자동 생성 {autoCount}건</span>
            </div>
            <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="상태" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        {Object.entries(STATUS_MAP).map(([key, val]) => (
                            <SelectItem key={key} value={key}>
                                {val.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select value={genFilter} onValueChange={setGenFilter}>
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="생성 유형" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="AUTO">자동</SelectItem>
                        <SelectItem value="OUTSOURCE">외주</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={patterns}
                    loading={loading}
                    emptyMessage="리핏 이력이 없습니다"
                />
            </div>
        </div>
    );
}
