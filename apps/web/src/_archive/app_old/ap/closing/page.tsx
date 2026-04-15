'use client';

import { useState, useEffect } from 'react';
import {
    getMonthlyClosings,
    createMonthlyClosing,
    confirmMonthlyClosing,
} from '@/actions/accounts-payable';
import type { MonthlyClosing } from '@solto/shared';
import {
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    VirtualDataTable,
} from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

const fmt = (n: number) => n.toLocaleString('ko-KR');

const columns: ColumnDef<MonthlyClosing, unknown>[] = [
    {
        id: 'supplier',
        header: '업체명',
        cell: ({ row }) => {
            const s = (row.original as { suppliers?: { name?: string } | null }).suppliers;
            return <span className="font-medium">{s?.name || '-'}</span>;
        },
    },
    {
        accessorKey: 'entity_type',
        header: '법인',
        cell: ({ row }) =>
            (row.original.entity_type as string | null) === 'CORPORATE' ? '법인' : '개인',
    },
    {
        accessorKey: 'receivable_balance',
        header: '미수금(USD)',
        cell: ({ row }) => (
            <span className="text-right block">${fmt(row.original.receivable_balance)}</span>
        ),
    },
    {
        accessorKey: 'receivable_balance_krw',
        header: '미수금(KRW)',
        cell: ({ row }) => (
            <span className="text-right block">₩{fmt(row.original.receivable_balance_krw)}</span>
        ),
    },
    {
        accessorKey: 'payable_balance',
        header: '미지급금(USD)',
        cell: ({ row }) => (
            <span className="text-right block">${fmt(row.original.payable_balance)}</span>
        ),
    },
    {
        accessorKey: 'payable_balance_krw',
        header: '미지급금(KRW)',
        cell: ({ row }) => (
            <span className="text-right block">₩{fmt(row.original.payable_balance_krw)}</span>
        ),
    },
    {
        accessorKey: 'is_confirmed',
        header: '상태',
        cell: ({ row }) => (
            <Badge
                variant={row.original.is_confirmed ? 'default' : 'outline'}
                className="text-[10px]"
            >
                {row.original.is_confirmed ? '확정' : '미확정'}
            </Badge>
        ),
    },
];

export default function APClosingPage() {
    const now = new Date();
    const [year, setYear] = useState(now.getFullYear().toString());
    const [month, setMonth] = useState((now.getMonth() + 1).toString());
    const [closings, setClosings] = useState<MonthlyClosing[]>([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        loadData();
    }, [year, month]);

    async function loadData() {
        setLoading(true);
        const data = await getMonthlyClosings({ year: Number(year), month: Number(month) });
        setClosings(data as MonthlyClosing[]);
        setLoading(false);
    }

    async function handleCreate() {
        setProcessing(true);
        await createMonthlyClosing({ closing_month: `${year}-${month.padStart(2, '0')}` });
        await loadData();
        setProcessing(false);
    }
    async function handleConfirm() {
        if (!confirm('마감을 확정하시겠습니까? 확정 후 수정이 불가합니다.')) return;
        setProcessing(true);
        for (const c of closings) {
            await confirmMonthlyClosing(c.id);
        }
        await loadData();
        setProcessing(false);
    }

    const isConfirmed = closings.length > 0 && closings.every((c) => c.is_confirmed);
    const years = Array.from({ length: 5 }, (_, i) => (now.getFullYear() - 2 + i).toString());
    const months = Array.from({ length: 12 }, (_, i) => (i + 1).toString());

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">월말 마감</h1>
            <div className="flex items-center gap-2">
                <Select value={year} onValueChange={setYear}>
                    <SelectTrigger className="w-28">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {years.map((y) => (
                            <SelectItem key={y} value={y}>
                                {y}년
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select value={month} onValueChange={setMonth}>
                    <SelectTrigger className="w-24">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {months.map((m) => (
                            <SelectItem key={m} value={m}>
                                {m}월
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {isConfirmed ? (
                    <Badge variant="default" className="ml-2">
                        확정됨
                    </Badge>
                ) : (
                    <div className="ml-2 flex gap-2">
                        <button
                            onClick={handleCreate}
                            disabled={processing}
                            className="rounded bg-blue-600 px-3 py-1.5 text-xs text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {processing ? '처리 중...' : '마감 생성'}
                        </button>
                        {closings.length > 0 && (
                            <button
                                onClick={handleConfirm}
                                disabled={processing}
                                className="rounded bg-green-600 px-3 py-1.5 text-xs text-white hover:bg-green-700 disabled:opacity-50"
                            >
                                마감 확정
                            </button>
                        )}
                    </div>
                )}
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={closings}
                    loading={loading}
                    emptyMessage="마감 데이터가 없습니다"
                />
            </div>
        </div>
    );
}
