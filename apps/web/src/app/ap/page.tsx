'use client';

import { useState, useEffect } from 'react';
import { getSupplierBalances, type SupplierBalance } from '@/actions/accounts-payable';
import type { APFilters, Brand } from '@solto/shared';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Input,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import Link from 'next/link';

const fmt = (n: number) => n.toLocaleString('ko-KR');
const fmtUsd = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2 });

const columns: ColumnDef<SupplierBalance, unknown>[] = [
    {
        accessorKey: 'supplier_name',
        header: '업체명',
        cell: ({ row }) => (
            <Link
                href={`/ap/transactions?supplier=${row.original.supplier_id}`}
                className="text-blue-600 hover:underline font-medium"
            >
                {row.original.supplier_name}
            </Link>
        ),
    },
    { accessorKey: 'brand', header: '브랜드' },
    {
        accessorKey: 'entity_type',
        header: '법인',
        cell: ({ row }) => (row.original.entity_type === 'CORPORATE' ? '법인' : '개인'),
    },
    {
        accessorKey: 'receivable_total',
        header: '미수금(USD)',
        cell: ({ row }) => (
            <span className="text-right block">{fmtUsd(row.original.receivable_total)}</span>
        ),
    },
    {
        accessorKey: 'receivable_krw',
        header: '미수금(KRW)',
        cell: ({ row }) => (
            <span className="text-right block">
                ₩{fmt(Math.round(row.original.receivable_krw))}
            </span>
        ),
    },
    {
        accessorKey: 'payable_total',
        header: '미지급금(USD)',
        cell: ({ row }) => (
            <span className="text-right block">{fmtUsd(row.original.payable_total)}</span>
        ),
    },
    {
        accessorKey: 'payable_krw',
        header: '미지급금(KRW)',
        cell: ({ row }) => (
            <span className="text-right block">₩{fmt(Math.round(row.original.payable_krw))}</span>
        ),
    },
    {
        accessorKey: 'net_balance_krw',
        header: '순잔액(KRW)',
        cell: ({ row }) => (
            <span
                className={`text-right block font-medium ${row.original.net_balance_krw >= 0 ? 'text-green-600' : 'text-red-600'}`}
            >
                ₩{fmt(Math.round(row.original.net_balance_krw))}
            </span>
        ),
    },
    {
        accessorKey: 'overdue_count',
        header: '연체',
        cell: ({ row }) =>
            row.original.overdue_count > 0 ? (
                <Badge variant="destructive" className="text-[10px]">
                    {row.original.overdue_count}건
                </Badge>
            ) : null,
    },
];

export default function APBalancePage() {
    const [balances, setBalances] = useState<SupplierBalance[]>([]);
    const [loading, setLoading] = useState(true);
    const [brandFilter, setBrandFilter] = useState('ALL');
    const [entityFilter, setEntityFilter] = useState('ALL');
    const [search, setSearch] = useState('');

    useEffect(() => {
        loadData();
    }, [brandFilter, entityFilter, search]);

    async function loadData() {
        setLoading(true);
        const filters: APFilters = {};
        if (brandFilter !== 'ALL') filters.brand = brandFilter as Brand;
        if (entityFilter !== 'ALL') filters.entity_type = entityFilter as 'PERSONAL' | 'CORPORATE';
        if (search) filters.search = search;
        const data = await getSupplierBalances(filters);
        setBalances(data);
        setLoading(false);
    }

    const totalReceivable = balances.reduce((s, b) => s + b.receivable_krw, 0);
    const totalPayable = balances.reduce((s, b) => s + b.payable_krw, 0);
    const totalNet = totalReceivable - totalPayable;

    return (
        <div className="space-y-4 p-4">
            <h1 className="text-lg font-semibold">업체별 잔액 현황</h1>
            <div className="grid gap-3 sm:grid-cols-3">
                <Card>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">미수금 총액</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold text-blue-600">
                            ₩{fmt(Math.round(totalReceivable))}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">미지급금 총액</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-bold text-red-600">
                            ₩{fmt(Math.round(totalPayable))}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-1">
                        <CardTitle className="text-xs text-gray-500">순잔액</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p
                            className={`text-lg font-bold ${totalNet >= 0 ? 'text-green-600' : 'text-red-600'}`}
                        >
                            ₩{fmt(Math.round(totalNet))}
                        </p>
                    </CardContent>
                </Card>
            </div>
            <div className="flex flex-wrap gap-2">
                <Select value={brandFilter} onValueChange={setBrandFilter}>
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="브랜드" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="MK">MK</SelectItem>
                        <SelectItem value="COACH">Coach</SelectItem>
                        <SelectItem value="KS">KS</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={entityFilter} onValueChange={setEntityFilter}>
                    <SelectTrigger className="w-32">
                        <SelectValue placeholder="법인" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="PERSONAL">개인</SelectItem>
                        <SelectItem value="CORPORATE">법인</SelectItem>
                    </SelectContent>
                </Select>
                <Input
                    placeholder="업체명 검색"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-48"
                />
            </div>
            <DataTable
                columns={columns}
                data={balances}
                loading={loading}
                searchKey="supplier_name"
                searchPlaceholder="업체명 검색..."
            />
        </div>
    );
}
