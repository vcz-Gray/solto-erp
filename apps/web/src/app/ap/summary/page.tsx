'use client';

import { useState, useEffect } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import { Card, CardContent, CardHeader, CardTitle, Input } from '@solto/ui';
import { toast } from 'sonner';
import { getAPMonthlySummary, getAPExportData } from '@/actions/accounts-payable';
import { LoadingButton } from '@/components/loading-button';
import { formatNumber } from '@/lib/format';
import { Download, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';

interface SupplierRow {
    supplier_id: string;
    supplier_name: string;
    receivable: number;
    receivableBalance: number;
    payable: number;
    payableBalance: number;
}

const supplierColumns: ColumnDef<SupplierRow>[] = [
    {
        accessorKey: 'supplier_name',
        header: '업체',
        cell: ({ row }) => <span className="font-medium">{row.original.supplier_name}</span>,
    },
    {
        accessorKey: 'receivable',
        header: '미수금',
        cell: ({ row }) => (
            <span className="text-right block">${formatNumber(row.original.receivable)}</span>
        ),
    },
    {
        accessorKey: 'receivableBalance',
        header: '미수금 잔액',
        cell: ({ row }) => (
            <span className="text-right text-green-600 block">
                ${formatNumber(row.original.receivableBalance)}
            </span>
        ),
    },
    {
        accessorKey: 'payable',
        header: '미지급금',
        cell: ({ row }) => (
            <span className="text-right block">${formatNumber(row.original.payable)}</span>
        ),
    },
    {
        accessorKey: 'payableBalance',
        header: '미지급금 잔액',
        cell: ({ row }) => (
            <span className="text-right text-red-600 block">
                ${formatNumber(row.original.payableBalance)}
            </span>
        ),
    },
];

/** SPEC-09 Task 7.1-7.3: 물품대 월간 요약 리포트 + Excel 내보내기 + CEO 요약 */
export default function APSummaryPage() {
    const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
    const [summary, setSummary] = useState<Awaited<ReturnType<typeof getAPMonthlySummary>> | null>(
        null,
    );
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);

    useEffect(() => {
        loadSummary();
    }, [month]);

    async function loadSummary() {
        setLoading(true);
        const data = await getAPMonthlySummary({ month });
        setSummary(data);
        setLoading(false);
    }

    async function handleExport() {
        setExporting(true);
        try {
            const data = await getAPExportData();
            const { utils, writeFile } = await import('xlsx');
            const rows = data.map((r) => ({
                업체: (r.suppliers as { name: string } | null)?.name || r.supplier_name || '',
                유형: r.transaction_type === 'RECEIVABLE' ? '미수금' : '미지급금',
                금액: r.amount,
                결제액: r.paid_amount,
                잔액: r.remaining_amount,
                통화: r.currency,
                만기일: r.due_date,
                상태: r.status,
            }));
            const ws = utils.json_to_sheet(rows);
            const wb = utils.book_new();
            utils.book_append_sheet(wb, ws, '물품대');
            writeFile(wb, `물품대_${month}.xlsx`);
            toast.success('Excel 내보내기 완료');
        } catch {
            toast.error('내보내기 실패');
        }
        setExporting(false);
    }

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">물품대 요약 리포트</h1>
                <div className="flex gap-2">
                    <Input
                        type="month"
                        value={month}
                        onChange={(e) => setMonth(e.target.value)}
                        className="w-40"
                    />
                    <LoadingButton variant="outline" onClick={handleExport} loading={exporting}>
                        <Download className="mr-2 h-4 w-4" />
                        Excel
                    </LoadingButton>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-12 text-muted-foreground">로딩 중...</div>
            ) : summary ? (
                <>
                    <div className="grid grid-cols-4 gap-4">
                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <TrendingUp className="h-4 w-4 text-green-600" />총 미수금
                                </div>
                                <p className="text-2xl font-bold mt-1">
                                    ${formatNumber(summary.totalReceivable)}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    잔액: ${formatNumber(summary.totalReceivableBalance)}
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <TrendingDown className="h-4 w-4 text-red-600" />총 미지급금
                                </div>
                                <p className="text-2xl font-bold mt-1">
                                    ${formatNumber(summary.totalPayable)}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    잔액: ${formatNumber(summary.totalPayableBalance)}
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <DollarSign className="h-4 w-4" />순 포지션
                                </div>
                                <p
                                    className={`text-2xl font-bold mt-1 ${summary.totalReceivableBalance - summary.totalPayableBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}
                                >
                                    $
                                    {formatNumber(
                                        summary.totalReceivableBalance -
                                            summary.totalPayableBalance,
                                    )}
                                </p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardContent className="pt-6">
                                <div className="text-sm text-muted-foreground">업체 수</div>
                                <p className="text-2xl font-bold mt-1">
                                    {summary.bySupplier.length}
                                </p>
                            </CardContent>
                        </Card>
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle>업체별 현황</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <DataTable columns={supplierColumns} data={summary.bySupplier} />
                        </CardContent>
                    </Card>
                </>
            ) : null}
        </div>
    );
}
