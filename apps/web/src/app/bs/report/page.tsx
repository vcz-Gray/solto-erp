'use client';

import { useState, useEffect } from 'react';
import { getBSMonthlyReport } from '@/actions/bs';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import dynamic from 'next/dynamic';

const BSReportCharts = dynamic(() => import('@/components/bs-report-charts'), { ssr: false });

interface MonthlyRow {
    month: number;
    buying: number;
    selling: number;
    margin: number;
    krwBuying: number;
    krwSelling: number;
    krwMargin: number;
    count: number;
}

interface QuarterlyRow {
    quarter: number;
    buying: number;
    selling: number;
    margin: number;
    krwBuying: number;
    krwSelling: number;
    krwMargin: number;
    count: number;
}

const fmt = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 0 });

const quarterlyColumns: ColumnDef<QuarterlyRow>[] = [
    {
        accessorKey: 'quarter',
        header: '분기',
        cell: ({ row }) => <span className="text-xs font-medium">Q{row.original.quarter}</span>,
    },
    {
        accessorKey: 'buying',
        header: '매입',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.buying)}</span>
        ),
    },
    {
        accessorKey: 'selling',
        header: '매출',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.selling)}</span>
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
        accessorKey: 'krwBuying',
        header: 'KRW 매입',
        cell: ({ row }) => (
            <span className="text-right text-xs block">₩{fmt(row.original.krwBuying)}</span>
        ),
    },
    {
        accessorKey: 'krwSelling',
        header: 'KRW 매출',
        cell: ({ row }) => (
            <span className="text-right text-xs block">₩{fmt(row.original.krwSelling)}</span>
        ),
    },
    {
        accessorKey: 'count',
        header: '건수',
        cell: ({ row }) => <span className="text-right text-xs block">{row.original.count}</span>,
    },
];

const monthlyColumns: ColumnDef<MonthlyRow>[] = [
    {
        accessorKey: 'month',
        header: '월',
        cell: ({ row }) => <span className="text-xs font-medium">{row.original.month}월</span>,
    },
    {
        accessorKey: 'buying',
        header: '매입',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.buying)}</span>
        ),
    },
    {
        accessorKey: 'selling',
        header: '매출',
        cell: ({ row }) => (
            <span className="text-right text-xs block">{fmt(row.original.selling)}</span>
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
        accessorKey: 'krwBuying',
        header: 'KRW 매입',
        cell: ({ row }) => (
            <span className="text-right text-xs block">₩{fmt(row.original.krwBuying)}</span>
        ),
    },
    {
        accessorKey: 'krwSelling',
        header: 'KRW 매출',
        cell: ({ row }) => (
            <span className="text-right text-xs block">₩{fmt(row.original.krwSelling)}</span>
        ),
    },
    {
        accessorKey: 'count',
        header: '건수',
        cell: ({ row }) => <span className="text-right text-xs block">{row.original.count}</span>,
    },
];

export default function BSReportPage() {
    const [year, setYear] = useState(new Date().getFullYear());
    const [brand, setBrand] = useState<string>('');
    const [region, setRegion] = useState<string>('');
    const [monthly, setMonthly] = useState<MonthlyRow[]>([]);
    const [quarterly, setQuarterly] = useState<QuarterlyRow[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, [year, brand, region]);

    async function loadData() {
        setLoading(true);
        const filters: { brand?: string; region?: string } = {};
        if (brand) filters.brand = brand;
        if (region) filters.region = region;
        const result = await getBSMonthlyReport(year, filters);
        setMonthly(result.monthly);
        setQuarterly(result.quarterly);
        setLoading(false);
    }

    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

    return (
        <div className="space-y-4 p-4">
            <h1 className="text-lg font-semibold">B&S 월별/분기별 리포트</h1>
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
                <Select
                    value={region || 'all'}
                    onValueChange={(v) => setRegion(v === 'all' ? '' : v)}
                >
                    <SelectTrigger className="w-28">
                        <SelectValue placeholder="지역" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">전체</SelectItem>
                        <SelectItem value="KOREA">한국</SelectItem>
                        <SelectItem value="VIETNAM">베트남</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <BSReportCharts monthly={monthly} />

            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">분기별 요약</CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable columns={quarterlyColumns} data={quarterly} loading={loading} />
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">월별 상세</CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable columns={monthlyColumns} data={monthly} loading={loading} />
                </CardContent>
            </Card>
        </div>
    );
}
