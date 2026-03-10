'use client';

import { useState, useEffect } from 'react';
import { getTestResults } from '@/actions/tests';
import type { TestResultRecord } from '@solto/shared';
import { Badge, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';

const columns: ColumnDef<TestResultRecord, unknown>[] = [
    {
        accessorKey: 'test_date',
        header: '테스트일',
        cell: ({ row }) => row.original.test_date || '-',
    },
    {
        id: 'product',
        header: '제품',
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
    { accessorKey: 'test_type', header: '유형' },
    { accessorKey: 'test_institution', header: '기관' },
    {
        accessorKey: 'overall_result',
        header: '판정',
        cell: ({ row }) =>
            row.original.overall_result ? (
                <Badge
                    variant={row.original.overall_result === 'PASS' ? 'default' : 'destructive'}
                    className="text-[10px]"
                >
                    {row.original.overall_result}
                </Badge>
            ) : (
                <span className="text-gray-400">-</span>
            ),
    },
    {
        accessorKey: 'dev_chart_updated',
        header: '차트 반영',
        cell: ({ row }) => (row.original.dev_chart_updated ? '✓' : '-'),
    },
];

export default function TestsPage() {
    const [results, setResults] = useState<TestResultRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [resultFilter, setResultFilter] = useState('ALL');

    useEffect(() => {
        loadData();
    }, [typeFilter, resultFilter]);

    async function loadData() {
        setLoading(true);
        const filters: { test_type?: string; overall_result?: string } = {};
        if (typeFilter !== 'ALL') filters.test_type = typeFilter;
        if (resultFilter !== 'ALL') filters.overall_result = resultFilter;
        const data = await getTestResults(filters);
        setResults(data);
        setLoading(false);
    }

    const passCount = results.filter((r) => r.overall_result === 'PASS').length;
    const failCount = results.filter((r) => r.overall_result === 'FAIL').length;
    const passRate = results.length > 0 ? Math.round((passCount / results.length) * 100) : 0;

    return (
        <div className="space-y-4 p-4">
            <h1 className="text-lg font-semibold">테스트 이력</h1>
            <div className="flex gap-4 text-xs text-gray-500">
                <span>전체 {results.length}건</span>
                <span className="text-green-600">
                    Pass {passCount}건 ({passRate}%)
                </span>
                <span className="text-red-600">Fail {failCount}건</span>
            </div>
            <div className="flex gap-2">
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="유형" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="PHYSICAL">Physical</SelectItem>
                        <SelectItem value="CHEMICAL">Chemical</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={resultFilter} onValueChange={setResultFilter}>
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="판정" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="PASS">Pass</SelectItem>
                        <SelectItem value="FAIL">Fail</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <DataTable
                columns={columns}
                data={results}
                loading={loading}
                emptyMessage="테스트 결과가 없습니다"
            />
        </div>
    );
}
