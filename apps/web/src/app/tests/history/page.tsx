'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@solto/supabase/client';
import { Card, CardContent, Badge, VirtualDataTable } from '@solto/ui';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface TestRecord {
    id: string;
    product_name: string;
    season_code: string;
    test_type: string;
    test_source: string;
    overall_result: string;
    tested_at: string;
    items_count: number;
    pass_count: number;
    fail_count: number;
}

const columns: ColumnDef<TestRecord>[] = [
    {
        accessorKey: 'product_name',
        header: '제품명',
        cell: ({ row }) => <span className="font-medium">{row.original.product_name}</span>,
    },
    {
        accessorKey: 'season_code',
        header: '시즌',
        cell: ({ row }) => <Badge variant="outline">{row.original.season_code}</Badge>,
    },
    {
        accessorKey: 'test_type',
        header: '유형',
        cell: ({ row }) => <Badge variant="secondary">{row.original.test_type}</Badge>,
    },
    {
        accessorKey: 'test_source',
        header: '출처',
    },
    {
        accessorKey: 'overall_result',
        header: '결과',
        cell: ({ row }) => (
            <Badge variant={row.original.overall_result === 'PASS' ? 'default' : 'destructive'}>
                {row.original.overall_result === 'PASS' ? (
                    <CheckCircle2 className="size-3 mr-1" />
                ) : (
                    <XCircle className="size-3 mr-1" />
                )}
                {row.original.overall_result}
            </Badge>
        ),
    },
    {
        id: 'items',
        header: '항목',
        cell: ({ row }) => (
            <span className="text-xs">
                <span className="text-green-600">{row.original.pass_count}P</span> /{' '}
                <span className="text-red-600">{row.original.fail_count}F</span> /{' '}
                {row.original.items_count}
            </span>
        ),
    },
    {
        accessorKey: 'tested_at',
        header: '테스트일',
        cell: ({ row }) => (
            <span className="text-xs">
                {new Date(row.original.tested_at).toLocaleDateString('ko-KR')}
            </span>
        ),
    },
];

export default function TestHistoryPage() {
    const [records, setRecords] = useState<TestRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('test_results')
            .select(
                'id, test_type, test_institution, overall_result, test_date, products(canonical_name), seasons(code)',
            )
            .order('test_date', { ascending: false })
            .limit(100)
            .then(({ data }) => {
                setRecords(
                    (data || []).map((r) => {
                        const row = r as Record<string, unknown>;
                        return {
                            id: row.id as string,
                            product_name:
                                (row.products as Record<string, string> | null)?.canonical_name ||
                                '-',
                            season_code:
                                (row.seasons as Record<string, string> | null)?.code || '-',
                            test_type: row.test_type as string,
                            test_source: row.test_institution as string,
                            overall_result: (row.overall_result as string) || 'UNKNOWN',
                            tested_at: (row.test_date as string) || '',
                            items_count: 0,
                            pass_count: 0,
                            fail_count: 0,
                        };
                    }),
                );
                setLoading(false);
            });
    }, []);

    const totalPass = records.filter((r) => r.overall_result === 'PASS').length;
    const totalFail = records.filter((r) => r.overall_result === 'FAIL').length;
    const passRate = records.length > 0 ? Math.round((totalPass / records.length) * 100) : 0;

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-2xl font-semibold">테스트 이력</h1>

            <div className="grid gap-4 sm:grid-cols-4">
                <Card>
                    <CardContent className="pt-4">
                        <p className="text-sm text-muted-foreground">전체 테스트</p>
                        <p className="text-2xl font-bold">{records.length}건</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4">
                        <p className="text-sm text-muted-foreground">Pass</p>
                        <p className="text-2xl font-bold text-green-600">{totalPass}건</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4">
                        <p className="text-sm text-muted-foreground">Fail</p>
                        <p className="text-2xl font-bold text-red-600">{totalFail}건</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4">
                        <p className="text-sm text-muted-foreground">Pass Rate</p>
                        <p className="text-2xl font-bold">{passRate}%</p>
                    </CardContent>
                </Card>
            </div>

            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={records}
                    loading={loading}
                    emptyMessage="테스트 이력이 없습니다"
                />
            </div>
        </div>
    );
}
