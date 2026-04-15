'use client';

import { useState, useEffect } from 'react';
import { getAPMonthlyReport, getOverdueAlerts } from '@/actions/accounts-payable';
import type { ColumnDef } from '@tanstack/react-table';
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
    VirtualDataTable,
} from '@solto/ui';

interface MonthlyRow {
    month: number;
    receivable: number;
    payable: number;
    net: number;
    receivableKrw: number;
    payableKrw: number;
    netKrw: number;
    paidCount: number;
    openCount: number;
    overdueCount: number;
}

interface QuarterlyRow {
    quarter: number;
    receivable: number;
    payable: number;
    net: number;
    receivableKrw: number;
    payableKrw: number;
    netKrw: number;
    paidCount: number;
    openCount: number;
    overdueCount: number;
}

const fmt = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 0 });

const quarterlyColumns: ColumnDef<QuarterlyRow>[] = [
    {
        accessorKey: 'quarter',
        header: '분기',
        cell: ({ row }) => <span className="text-xs font-medium">Q{row.original.quarter}</span>,
    },
    {
        accessorKey: 'receivable',
        header: '미수금',
        cell: ({ row }) => (
            <span className="text-right text-xs text-blue-600 block">
                {fmt(row.original.receivable)}
            </span>
        ),
    },
    {
        accessorKey: 'payable',
        header: '미지급금',
        cell: ({ row }) => (
            <span className="text-right text-xs text-red-600 block">
                {fmt(row.original.payable)}
            </span>
        ),
    },
    {
        accessorKey: 'net',
        header: '순잔액',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.net)}</span>
        ),
    },
    {
        accessorKey: 'paidCount',
        header: '결제완료',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{row.original.paidCount}</span>
        ),
    },
    {
        accessorKey: 'openCount',
        header: '미결',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{row.original.openCount}</span>
        ),
    },
    {
        accessorKey: 'overdueCount',
        header: '연체',
        cell: ({ row }) => (
            <span className="text-right text-xs block">
                {row.original.overdueCount > 0 ? (
                    <Badge variant="destructive" className="text-[10px]">
                        {row.original.overdueCount}
                    </Badge>
                ) : (
                    '0'
                )}
            </span>
        ),
    },
];

const monthlyColumns: ColumnDef<MonthlyRow>[] = [
    {
        accessorKey: 'month',
        header: '월',
        cell: ({ row }) => <span className="text-xs font-medium">{row.original.month}월</span>,
    },
    {
        accessorKey: 'receivable',
        header: '미수금',
        cell: ({ row }) => (
            <span className="text-right text-xs text-blue-600 block">
                {fmt(row.original.receivable)}
            </span>
        ),
    },
    {
        accessorKey: 'payable',
        header: '미지급금',
        cell: ({ row }) => (
            <span className="text-right text-xs text-red-600 block">
                {fmt(row.original.payable)}
            </span>
        ),
    },
    {
        accessorKey: 'net',
        header: '순잔액',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.net)}</span>
        ),
    },
    {
        accessorKey: 'receivableKrw',
        header: 'KRW 미수',
        cell: ({ row }) => (
            <span className="text-right text-xs block">₩{fmt(row.original.receivableKrw)}</span>
        ),
    },
    {
        accessorKey: 'payableKrw',
        header: 'KRW 미지급',
        cell: ({ row }) => (
            <span className="text-right text-xs block">₩{fmt(row.original.payableKrw)}</span>
        ),
    },
    {
        accessorKey: 'overdueCount',
        header: '연체',
        cell: ({ row }) => (
            <span className="text-right text-xs block">
                {row.original.overdueCount > 0 ? (
                    <Badge variant="destructive" className="text-[10px]">
                        {row.original.overdueCount}
                    </Badge>
                ) : (
                    '0'
                )}
            </span>
        ),
    },
];

export default function APReportPage() {
    const [year, setYear] = useState(new Date().getFullYear());
    const [brand, setBrand] = useState('');
    const [monthly, setMonthly] = useState<MonthlyRow[]>([]);
    const [quarterly, setQuarterly] = useState<QuarterlyRow[]>([]);
    const [alerts, setAlerts] = useState<{
        overdueTotal: number;
        overdueKrw: number;
        dueSoonTotal: number;
        dueSoonKrw: number;
    }>({
        overdueTotal: 0,
        overdueKrw: 0,
        dueSoonTotal: 0,
        dueSoonKrw: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, [year, brand]);

    async function loadData() {
        setLoading(true);
        const [report, alertData] = await Promise.all([
            getAPMonthlyReport(brand ? { month: `${year}` } : { month: `${year}` }),
            getOverdueAlerts(),
        ]);
        // Map report.bySupplier to monthly/quarterly display rows
        const monthlyRows: MonthlyRow[] = [
            {
                month: 1,
                receivable: report.totalAmount,
                payable: report.totalPaid,
                net: report.totalRemaining,
                receivableKrw: 0,
                payableKrw: 0,
                netKrw: 0,
                paidCount: 0,
                openCount: 0,
                overdueCount: 0,
            },
        ];
        setMonthly(monthlyRows);
        setQuarterly([]);
        const overdueTotal = alertData.reduce((s, a) => s + a.amount, 0);
        setAlerts({
            overdueTotal,
            overdueKrw: 0,
            dueSoonTotal: 0,
            dueSoonKrw: 0,
        });
        setLoading(false);
    }

    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">물품대 리포트</h1>
            <div className="flex gap-2">
                <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                    <SelectTrigger className="w-28">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {years.map((y) => (
                            <SelectItem key={y} value={String(y)}>
                                {y}년
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select
                    value={brand || 'all'}
                    onValueChange={(v) => setBrand(v === 'all' ? '' : v)}
                >
                    <SelectTrigger className="w-28">
                        <SelectValue placeholder="브랜드" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">전체</SelectItem>
                        <SelectItem value="MK">MK</SelectItem>
                        <SelectItem value="COACH">Coach</SelectItem>
                        <SelectItem value="KS">KS</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* 알림 요약 */}
            <div className="grid gap-3 sm:grid-cols-4">
                <Card className={alerts.overdueTotal > 0 ? 'border-red-300 bg-red-50' : ''}>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">연체 잔액</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold text-red-600">
                            ${fmt(alerts.overdueTotal)}
                        </p>
                        <p className="text-[10px] text-gray-400">₩{fmt(alerts.overdueKrw)}</p>
                    </CardContent>
                </Card>
                <Card className={alerts.dueSoonTotal > 0 ? 'border-yellow-300 bg-yellow-50' : ''}>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">만기 임박 (7일)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold text-yellow-600">
                            ${fmt(alerts.dueSoonTotal)}
                        </p>
                        <p className="text-[10px] text-gray-400">₩{fmt(alerts.dueSoonKrw)}</p>
                    </CardContent>
                </Card>
            </div>

            {/* 분기별 */}
            <h3 className="text-sm font-medium">분기별 요약</h3>
            <div className="flex-1 min-h-0">
                <VirtualDataTable columns={quarterlyColumns} data={quarterly} loading={loading} />
            </div>

            {/* 월별 */}
            <h3 className="text-sm font-medium">월별 상세</h3>
            <div className="flex-1 min-h-0">
                <VirtualDataTable columns={monthlyColumns} data={monthly} loading={loading} />
            </div>
        </div>
    );
}
