'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@solto/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, Badge, Progress } from '@solto/ui';
import { AlertTriangle, Building2, DollarSign, Clock } from 'lucide-react';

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
    const [loading, setLoading] = useState(true);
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

    return (
        <div className="p-6 space-y-6">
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

            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">업체별 연체 현황</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="p-3 text-left">업체명</th>
                                <th className="p-3 text-right">연체 금액</th>
                                <th className="p-3 text-center">건수</th>
                                <th className="p-3 text-center">최대 연체일</th>
                                <th className="p-3 text-left">최초 만기일</th>
                                <th className="p-3 text-center">심각도</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((d) => (
                                <tr key={d.supplier_id} className="border-t">
                                    <td className="p-3 font-medium">{d.supplier_name}</td>
                                    <td className="p-3 text-right font-mono">
                                        {d.currency} {d.total_overdue.toLocaleString()}
                                    </td>
                                    <td className="p-3 text-center">{d.overdue_count}</td>
                                    <td className="p-3 text-center">
                                        <Badge variant={severityColor(d.days_overdue_max)}>
                                            {d.days_overdue_max}일
                                        </Badge>
                                    </td>
                                    <td className="p-3 text-xs">{d.oldest_due_date}</td>
                                    <td className="p-3 text-center">
                                        <div className="w-20 mx-auto">
                                            <Progress
                                                value={Math.min(100, d.days_overdue_max * 3)}
                                                className="h-2"
                                            />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {data.length === 0 && !loading && (
                        <p className="text-center text-muted-foreground py-8">
                            연체 업체가 없습니다
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
