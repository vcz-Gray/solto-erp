'use client';

import { useState, useEffect, useCallback } from 'react';
import { getExchangeRates, createExchangeRate } from '@/actions/exchange-rates';
import type { ExchangeRate, ExchangeRateFilters } from '@solto/shared';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Label,
    Badge,
    VirtualDataTable,
} from '@solto/ui';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';

export default function ExchangeRatesPage() {
    const [rates, setRates] = useState<ExchangeRate[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<ExchangeRateFilters>({ page: 1, pageSize: 20 });
    const [form, setForm] = useState({ rate_date: '', rate: '', is_default: false, notes: '' });
    const [submitting, setSubmitting] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        const result = await getExchangeRates(filters);
        setRates(result.data);
        setTotal(result.total);
        setLoading(false);
    }, [filters]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    async function handleSubmit() {
        if (!form.rate_date || !form.rate) {
            toast.error('날짜와 환율을 입력하세요');
            return;
        }
        setSubmitting(true);
        const result = await createExchangeRate({
            rate_date: form.rate_date,
            rate: Number(form.rate),
            is_default: form.is_default,
            notes: form.notes || null,
            source: 'MANUAL',
        });
        setSubmitting(false);
        if (result.success) {
            toast.success('환율이 저장되었습니다');
            setForm({ rate_date: '', rate: '', is_default: false, notes: '' });
            fetchData();
        } else {
            toast.error(result.message);
        }
    }

    const totalPages = Math.ceil(total / (filters.pageSize || 20));

    const rateColumns: ColumnDef<ExchangeRate>[] = [
        {
            accessorKey: 'rate_date',
            header: '날짜',
            cell: ({ row }) => <span className="text-xs">{row.original.rate_date}</span>,
        },
        {
            id: 'currency_pair',
            header: '통화',
            cell: ({ row }) => (
                <span className="text-xs">
                    {row.original.from_currency}/{row.original.to_currency}
                </span>
            ),
        },
        {
            accessorKey: 'rate',
            header: () => <div className="text-right">환율</div>,
            cell: ({ row }) => (
                <div className="text-right text-xs">
                    {Number(row.original.rate).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                    })}
                </div>
            ),
        },
        {
            accessorKey: 'source',
            header: '소스',
            cell: ({ row }) => <span className="text-xs">{row.original.source || '-'}</span>,
        },
        {
            accessorKey: 'is_default',
            header: '기본',
            cell: ({ row }) =>
                row.original.is_default ? <Badge variant="default">기본</Badge> : null,
        },
        {
            accessorKey: 'notes',
            header: '비고',
            cell: ({ row }) => <span className="text-xs">{row.original.notes || '-'}</span>,
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <h1 className="text-lg font-semibold">환율 관리</h1>

            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">환율 등록</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-5 gap-3 items-end">
                        <div>
                            <Label>날짜 *</Label>
                            <Input
                                type="date"
                                value={form.rate_date}
                                onChange={(e) => setForm({ ...form, rate_date: e.target.value })}
                            />
                        </div>
                        <div>
                            <Label>USD/KRW 환율 *</Label>
                            <Input
                                type="number"
                                step="0.01"
                                value={form.rate}
                                onChange={(e) => setForm({ ...form, rate: e.target.value })}
                                placeholder="1350.00"
                            />
                        </div>
                        <div>
                            <Label>비고</Label>
                            <Input
                                value={form.notes}
                                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.is_default}
                                onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
                                id="is_default"
                            />
                            <Label htmlFor="is_default">기본 환율</Label>
                        </div>
                        <Button onClick={handleSubmit} disabled={submitting}>
                            {submitting ? '저장 중...' : '저장'}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <div className="flex items-center justify-between">
                <span className="text-sm font-medium">환율 이력</span>
                <div className="flex gap-2">
                    <Input
                        type="date"
                        className="w-36"
                        value={filters.date_from || ''}
                        onChange={(e) =>
                            setFilters({
                                ...filters,
                                date_from: e.target.value || undefined,
                                page: 1,
                            })
                        }
                    />
                    <Input
                        type="date"
                        className="w-36"
                        value={filters.date_to || ''}
                        onChange={(e) =>
                            setFilters({
                                ...filters,
                                date_to: e.target.value || undefined,
                                page: 1,
                            })
                        }
                    />
                </div>
            </div>

            <div className="flex-1 min-h-0">
                <VirtualDataTable data={rates} columns={rateColumns} />
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">총 {total}건</span>
                    <div className="flex gap-1">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={filters.page === 1}
                            onClick={() =>
                                setFilters({ ...filters, page: (filters.page || 1) - 1 })
                            }
                        >
                            이전
                        </Button>
                        <span className="flex items-center px-2">
                            {filters.page} / {totalPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={filters.page === totalPages}
                            onClick={() =>
                                setFilters({ ...filters, page: (filters.page || 1) + 1 })
                            }
                        >
                            다음
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
