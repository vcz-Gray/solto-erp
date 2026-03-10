'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, Badge, Input } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { createClient } from '@solto/supabase/client';
import { DataTable } from '@/components/data-table';
import { formatDate } from '@/lib/format';
import { History } from 'lucide-react';

interface AllocationHistory {
    id: string;
    order_line_id: string;
    po_number: string;
    product_name: string;
    factory_name: string;
    allocated_by: string;
    allocation_type: string;
    allocated_at: string;
}

const columns: ColumnDef<AllocationHistory, unknown>[] = [
    {
        accessorKey: 'po_number',
        header: 'PO 번호',
        cell: ({ row }) => <span className="font-mono">{row.original.po_number}</span>,
    },
    { accessorKey: 'product_name', header: '제품' },
    { accessorKey: 'factory_name', header: '배분 공장' },
    {
        accessorKey: 'allocation_type',
        header: '배분 유형',
        cell: ({ row }) => (
            <Badge variant={row.original.allocation_type === 'AUTO' ? 'secondary' : 'outline'}>
                {row.original.allocation_type === 'AUTO' ? '자동' : '수동'}
            </Badge>
        ),
    },
    {
        accessorKey: 'allocated_at',
        header: '배분일',
        cell: ({ row }) => formatDate(row.original.allocated_at),
    },
];

/** SPEC-13 Task 6.1: 배분 이력 UI */
export default function AllocationHistoryPage() {
    const [data, setData] = useState<AllocationHistory[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    async function loadData() {
        setLoading(true);
        const supabase = createClient();
        const { data: result } = await supabase
            .from('factory_allocations')
            .select('*, factories(name), order_lines(po_number, products(canonical_name))')
            .order('created_at', { ascending: false })
            .limit(200);

        setData(
            (result || []).map((r: Record<string, unknown>) => ({
                id: r.id as string,
                order_line_id: (r.order_line_id as string) || '',
                po_number: ((r.order_lines as Record<string, unknown>)?.po_number as string) || '',
                product_name:
                    ((
                        (r.order_lines as Record<string, unknown>)?.products as Record<
                            string,
                            unknown
                        >
                    )?.canonical_name as string) || '',
                factory_name: ((r.factories as Record<string, unknown>)?.name as string) || '',
                allocated_by: (r.allocated_by as string) || '',
                allocation_type: (r.allocation_type as string) || 'MANUAL',
                allocated_at: (r.created_at as string) || '',
            })),
        );
        setLoading(false);
    }

    return (
        <div className="space-y-6 p-6">
            <h1 className="text-2xl font-semibold flex items-center gap-2">
                <History className="h-6 w-6" />
                배분 이력
            </h1>
            <Card>
                <CardContent className="pt-6">
                    <DataTable
                        columns={columns}
                        data={data}
                        loading={loading}
                        searchKey="po_number"
                        searchPlaceholder="PO/제품/공장 검색..."
                    />
                </CardContent>
            </Card>
        </div>
    );
}
