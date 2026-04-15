'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@solto/supabase/client';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Badge,
    Progress,
    VirtualDataTable,
} from '@solto/ui';
import { AlertTriangle, Building2, DollarSign } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface SupplierOverdue {
    supplier_id: string;
    supplier_name: string;
    total_overdue: number;
    overdue_count: number;
    oldest_due_date: string;
    currency: string;
    days_overdue_max: number;
}

export default function OverdueDashboardPage() {
    const [data, setData] = useState<SupplierOverdue[]>([]);
    const [_loading, setLoading] = useState(true);
    const [totalOverdue, setTotalOverdue] = useState(0);
    const [totalCount, setTotalCount] = useState(0);

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('accounts_payable')
            .select('supplier_id, amount, currency, due_date, suppliers(name)')
            .eq('status', 'OVERDUE')
            .order('due_date', { ascending: true })
            .then(({ data: rows }) => {
                const map = new Map<string, SupplierOverdue>();
                const today = new Date();
                (rows || []).forEach((r) => {
                    const row = r as Record<string, unknown>;
                    const supplierId = row.supplier_id as string;
                    const supplierName = (row.suppliers as { name: string } | null)?.name || '-';
                    const amount = Number(row.amount) || 0;
                    const dueDate = row.due_date as string;
                    const daysOverdue = Math.floor(
                        (today.getTime() - new Date(dueDate).getTime()) / 86400000,
                    );

                    if (!map.has(supplierId)) {
                        map.set(supplierId, {
                            supplier_id: supplierId,
                            supplier_name: supplierName,
                            total_overdue: 0,
                            overdue_count: 0,
                            oldest_due_date: dueDate,
                            currency: (row.currency as string) || 'USD',
                            days_overdue_max: 0,
                        });
                    }
                    const entry = map.get(supplierId)!;
                    entry.total_overdue += amount;
                    entry.overdue_count++;
                    if (daysOverdue > entry.days_overdue_max) entry.days_overdue_max = daysOverdue;
                    if (dueDate < entry.oldest_due_date) entry.oldest_due_date = dueDate;
                });

                const result = Array.from(map.values()).sort(
                    (a, b) => b.total_overdue - a.total_overdue,
                );
                setData(result);
                setTotalOverdue(result.reduce((s, r) => s + r.total_overdue, 0));
                setTotalCount(result.reduce((s, r) => s + r.overdue_count, 0));
                setLoading(false);
            });
    }, []);

    const severityColor = (days: number) => {
        if (days >= 30) return 'destructive';
        if (days >= 14) return 'secondary';
        return 'outline';
    };

    const overdueColumns: ColumnDef<SupplierOverdue>[] = [
        {
            accessorKey: 'supplier_name',
            header: '업체명',
            cell: ({ row }) => <span className="font-medium">{row.original.supplier_name}</span>,
        },
        {
            accessorKey: 'total_overdue',
            header: () => <div className="text-right">연체 금액</div>,
            cell: ({ row }) => (
                <div className="text-right font-mono">
                    {row.original.currency} {row.original.total_overdue.toLocaleString()}
                </div>
            ),
        },
        {
            accessorKey: 'overdue_count',
            header: () => <div className="text-center">건수</div>,
            cell: ({ row }) => <div className="text-center">{row.original.overdue_count}</div>,
        },
        {
            accessorKey: 'days_overdue_max',
            header: () => <div className="text-center">최대 연체일</div>,
            cell: ({ row }) => (
                <div className="text-center">
                    <Badge variant={severityColor(row.original.days_overdue_max)}>
                        {row.original.days_overdue_max}일
                    </Badge>
                </div>
            ),
        },
        {
            accessorKey: 'oldest_due_date',
            header: '최초 만기일',
            cell: ({ row }) => <span className="text-xs">{row.original.oldest_due_date}</span>,
        },
        {
            id: 'severity',
            header: () => <div className="text-center">심각도</div>,
            cell: ({ row }) => (
                <div className="text-center">
                    <div className="w-20 mx-auto">
                        <Progress
                            value={Math.min(100, row.original.days_overdue_max * 3)}
                            className="h-2"
                        />
                    </div>
                </div>
            ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-2xl font-semibold">업체별 연체 현황 대시보드</h1>

            <div className="grid gap-4 sm:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm text-muted-foreground">
                            총 연체 금액
                        </CardTitle>
                        <DollarSign className="size-4 text-destructive" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-destructive">
                            ${totalOverdue.toLocaleString()}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm text-muted-foreground">연체 건수</CardTitle>
                        <AlertTriangle className="size-4 text-orange-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">{totalCount}건</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm text-muted-foreground">
                            연체 업체 수
                        </CardTitle>
                        <Building2 className="size-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{data.length}개</div>
                    </CardContent>
                </Card>
            </div>

            <div className="flex-1 min-h-0">
                <VirtualDataTable data={data} columns={overdueColumns} />
            </div>
        </div>
    );
}
