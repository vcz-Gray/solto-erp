'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getBSRecords } from '@/actions/bs';
import type { BSRecord } from '@solto/shared';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import { Card, CardContent, Button, Badge } from '@solto/ui';

const fmt = (n: number | null) =>
    n != null ? '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2 }) : '-';

export default function BSApprovalPage() {
    const router = useRouter();
    const [submitted, setSubmitted] = useState<BSRecord[]>([]);
    const [managerApproved, setManagerApproved] = useState<BSRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetch() {
            setLoading(true);
            const [s, m] = await Promise.all([
                getBSRecords({ approval_status: 'SUBMITTED', pageSize: 50 }),
                getBSRecords({ approval_status: 'MANAGER_APPROVED', pageSize: 50 }),
            ]);
            setSubmitted(s.data);
            setManagerApproved(m.data);
            setLoading(false);
        }
        fetch();
    }, []);

    const columns: ColumnDef<BSRecord>[] = [
        {
            accessorKey: 'processed_date',
            header: '처리일',
            cell: ({ row }) => (
                <span className="text-xs">{row.original.processed_date || '-'}</span>
            ),
        },
        {
            accessorKey: 'supplier_name',
            header: '업체',
            cell: ({ row }) => <span className="text-xs">{row.original.supplier_name || '-'}</span>,
        },
        {
            accessorKey: 'brand',
            header: '브랜드',
            cell: ({ row }) => <span className="text-xs">{row.original.brand}</span>,
        },
        {
            accessorKey: 'region',
            header: '지역',
            cell: ({ row }) => (
                <span className="text-xs">
                    {row.original.region === 'KOREA' ? '한국' : '베트남'}
                </span>
            ),
        },
        {
            accessorKey: 'selling_amount',
            header: '매출',
            cell: ({ row }) => (
                <span className="text-right text-xs block">{fmt(row.original.selling_amount)}</span>
            ),
        },
        {
            accessorKey: 'margin',
            header: '마진',
            cell: ({ row }) => (
                <span className="text-right text-xs block">{fmt(row.original.margin)}</span>
            ),
        },
        {
            id: 'action',
            header: '',
            cell: ({ row }) => (
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/bs/${row.original.id}`)}
                >
                    상세
                </Button>
            ),
        },
    ];

    if (loading) return <div className="p-4 text-sm text-gray-500">로딩 중...</div>;

    return (
        <div className="space-y-4 p-4">
            <h1 className="text-lg font-semibold">결재 대기</h1>

            <Card>
                <CardContent className="pt-4">
                    <div className="mb-2 flex items-center gap-2">
                        <span className="text-sm font-semibold">차장 결재 대기 (SUBMITTED)</span>
                        <Badge variant="outline">{submitted.length}건</Badge>
                    </div>
                    <DataTable columns={columns} data={submitted} emptyMessage="대기 건 없음" />
                </CardContent>
            </Card>

            <Card>
                <CardContent className="pt-4">
                    <div className="mb-2 flex items-center gap-2">
                        <span className="text-sm font-semibold">
                            사장 결재 대기 (MANAGER_APPROVED)
                        </span>
                        <Badge variant="outline">{managerApproved.length}건</Badge>
                    </div>
                    <DataTable
                        columns={columns}
                        data={managerApproved}
                        emptyMessage="대기 건 없음"
                    />
                </CardContent>
            </Card>
        </div>
    );
}
