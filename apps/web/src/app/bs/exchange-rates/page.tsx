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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Badge,
} from '@solto/ui';
import { toast } from 'sonner';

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

    return (
        <div className="space-y-4 p-4">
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

            <Card>
                <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-sm">환율 이력</CardTitle>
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
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>날짜</TableHead>
                                <TableHead>통화</TableHead>
                                <TableHead className="text-right">환율</TableHead>
                                <TableHead>소스</TableHead>
                                <TableHead>기본</TableHead>
                                <TableHead>비고</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="py-4 text-center text-xs text-gray-500"
                                    >
                                        로딩 중...
                                    </TableCell>
                                </TableRow>
                            ) : rates.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="py-4 text-center text-xs text-gray-500"
                                    >
                                        환율 데이터가 없습니다
                                    </TableCell>
                                </TableRow>
                            ) : (
                                rates.map((r) => (
                                    <TableRow key={r.id}>
                                        <TableCell className="text-xs">{r.rate_date}</TableCell>
                                        <TableCell className="text-xs">
                                            {r.from_currency}/{r.to_currency}
                                        </TableCell>
                                        <TableCell className="text-right text-xs">
                                            {Number(r.rate).toLocaleString('en-US', {
                                                minimumFractionDigits: 2,
                                            })}
                                        </TableCell>
                                        <TableCell className="text-xs">{r.source || '-'}</TableCell>
                                        <TableCell>
                                            {r.is_default ? (
                                                <Badge variant="default">기본</Badge>
                                            ) : null}
                                        </TableCell>
                                        <TableCell className="text-xs">{r.notes || '-'}</TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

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
