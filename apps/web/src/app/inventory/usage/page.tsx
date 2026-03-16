'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSampleUsageSummary } from '@/actions/sample-inventory';
import { Badge, Button, Tabs, TabsList, TabsTrigger, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

type UsageSummary = {
    usage_type: string;
    color_name: string;
    total_used: number;
    remaining: number;
    season_code: string | null;
};

const USAGE_TYPES = ['전체', '개발', '테스트', '재현', '기타'];

export default function UsagePage() {
    const [data, setData] = useState<UsageSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('전체');

    const loadData = useCallback(async () => {
        setLoading(true);
        const filters: Record<string, string> = {};
        if (tab !== '전체') filters.usage_type = tab;
        const result = await getSampleUsageSummary(filters);
        if (result.success && result.data) setData(result.data);
        setLoading(false);
    }, [tab]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const columns: ColumnDef<UsageSummary, unknown>[] = [
        { accessorKey: 'usage_type', header: '용도' },
        { accessorKey: 'color_name', header: '칼라' },
        {
            accessorKey: 'total_used',
            header: '사용미터',
            cell: ({ row }) => row.original.total_used.toLocaleString(),
        },
        {
            accessorKey: 'remaining',
            header: '잔여재고',
            cell: ({ row }) => row.original.remaining.toLocaleString(),
        },
        {
            accessorKey: 'season_code',
            header: '시즌',
            cell: ({ row }) => row.original.season_code || '-',
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">용도별 사용량</h1>
            <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                    {USAGE_TYPES.map((t) => (
                        <TabsTrigger key={t} value={t}>
                            {t}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={data}
                    loading={loading}
                    emptyMessage="사용 이력이 없습니다"
                />
            </div>
        </div>
    );
}
